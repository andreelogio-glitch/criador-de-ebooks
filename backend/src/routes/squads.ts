import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { generateSquadPDF } from '../lib/pdf';

const router = Router();

// GET /api/squads - Listar todos os squads (com filtros)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { search, status } = req.query;
    
    const where: any = {};
    
    if (search && typeof search === 'string') {
      where.name = { contains: search, mode: 'insensitive' };
    }
    
    if (status && typeof status === 'string') {
      where.status = status;
    }
    
    const squads = await prisma.squad.findMany({
      where,
      include: { tasks: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(squads);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar squads' });
  }
});

// GET /api/squads/:id - Obter detalhes de um squad
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const squad = await prisma.squad.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { tasks: true },
    });
    if (!squad) {
      return res.status(404).json({ error: 'Squad não encontrado' });
    }
    res.json(squad);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar squad' });
  }
});

// POST /api/squads - Criar novo squad
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, status = 'pendente' } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Nome do squad é obrigatório' });
    }
    
    const newSquad = await prisma.squad.create({
      data: {
        name,
        status,
        progress: 0,
      },
    });
    
    // Emit WebSocket event
    const io = req.app.get('io');
    io.emit('squad:created', newSquad);
    
    res.status(201).json(newSquad);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Squad com este nome já existe' });
    }
    res.status(500).json({ error: 'Erro ao criar squad' });
  }
});

// POST /api/squads/from-template/:templateId - Criar squad a partir de template
router.post('/from-template/:templateId', async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    const templateId = parseInt(req.params.templateId);

    if (!name) {
      return res.status(400).json({ error: 'Nome do squad é obrigatório' });
    }

    // Get template
    const template = await prisma.template.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      return res.status(404).json({ error: 'Template não encontrado' });
    }

    // Create squad with template tasks
    const newSquad = await prisma.squad.create({
      data: {
        name,
        status: 'pendente',
        progress: 0,
      },
    });

    // Parse template tasks and create them
    const templateTasks = JSON.parse(template.tasks);
    if (Array.isArray(templateTasks)) {
      for (const task of templateTasks) {
        await prisma.task.create({
          data: {
            title: task.title,
            status: task.status || 'aguardando',
            squadId: newSquad.id,
          },
        });
      }
    }

    // Fetch squad with tasks
    const squadWithTasks = await prisma.squad.findUnique({
      where: { id: newSquad.id },
      include: { tasks: true },
    });

    // Emit WebSocket event
    const io = req.app.get('io');
    io.emit('squad:created', squadWithTasks);

    res.status(201).json(squadWithTasks);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Squad com este nome já existe' });
    }
    console.error('Erro ao criar squad a partir de template:', error);
    res.status(500).json({ error: 'Erro ao criar squad a partir de template' });
  }
});

// PATCH /api/squads/:id - Atualizar squad
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { name, status, progress } = req.body;
    
    const squad = await prisma.squad.update({
      where: { id: parseInt(req.params.id) },
      data: {
        ...(name && { name }),
        ...(status && { status }),
        ...(typeof progress === 'number' && { progress }),
      },
    });
    
    // Emit WebSocket event
    const io = req.app.get('io');
    io.emit('squad:updated', squad);
    
    res.json(squad);
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Squad não encontrado' });
    }
    res.status(500).json({ error: 'Erro ao atualizar squad' });
  }
});

// GET /api/squads/:id/export-pdf - Exportar squad em PDF
router.get('/:id/export-pdf', async (req: Request, res: Response) => {
  try {
    const squad = await prisma.squad.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { tasks: true },
    });

    if (!squad) {
      return res.status(404).json({ error: 'Squad não encontrado' });
    }

    const pdfBuffer = await generateSquadPDF(squad);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="squad-${squad.name.replace(/\s+/g, '-')}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);

    res.send(pdfBuffer);
  } catch (error) {
    console.error('Erro ao gerar PDF:', error);
    res.status(500).json({ error: 'Erro ao gerar PDF' });
  }
});

export default router;
