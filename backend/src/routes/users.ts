import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken, authorizeRole } from '../middleware/auth';

const router = Router();

// GET /api/users - Listar todos os usuários (apenas admin)
router.get('/', authenticateToken, authorizeRole(['admin']), async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, name: true, role: true, createdAt: true, updatedAt: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar usuários' });
  }
});

// GET /api/users/me - Obter dados do usuário logado
router.get('/me', authenticateToken, async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, email: true, name: true, role: true, createdAt: true, updatedAt: true },
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar usuário' });
  }
});

// GET /api/users/:id - Obter detalhes de um usuário (admin ou próprio usuário)
router.get('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.id);

    // Admin pode ver qualquer usuário, usuários normais só podem ver a si mesmos
    if (req.user!.role !== 'admin' && req.user!.id !== userId) {
      return res.status(403).json({ error: 'Acesso negado' });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true, createdAt: true, updatedAt: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar usuário' });
  }
});

// PATCH /api/users/:id/role - Mudar role de um usuário (apenas admin)
router.patch('/:id/role', authenticateToken, authorizeRole(['admin']), async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.id);
    const { role } = req.body;

    const validRoles = ['admin', 'editor', 'member'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Role inválida. Válidas: admin, editor, member' });
    }

    // Admin não pode remover a si mesmo
    if (req.user!.id === userId && role !== 'admin') {
      return res.status(400).json({ error: 'Não pode remover seu próprio acesso de admin' });
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, email: true, name: true, role: true },
    });

    // Emit WebSocket event
    const io = req.app.get('io');
    io.emit('user:role-changed', user);

    res.json(user);
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    res.status(500).json({ error: 'Erro ao atualizar role' });
  }
});

// DELETE /api/users/:id - Deletar usuário (apenas admin, não pode deletar a si mesmo)
router.delete('/:id', authenticateToken, authorizeRole(['admin']), async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.id);

    if (req.user!.id === userId) {
      return res.status(400).json({ error: 'Não pode deletar sua própria conta' });
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    // Emit WebSocket event
    const io = req.app.get('io');
    io.emit('user:deleted', { userId });

    res.json({ success: true, message: 'Usuário deletado com sucesso' });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    res.status(500).json({ error: 'Erro ao deletar usuário' });
  }
});

export default router;
