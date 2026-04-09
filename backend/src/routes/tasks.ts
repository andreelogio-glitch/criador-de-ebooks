import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';

const router = Router();

// GET /api/tasks - Listar todas as tarefas
router.get('/', async (req: Request, res: Response) => {
  try {
    const { squadId } = req.query;
    
    if (squadId) {
      const tasks = await prisma.task.findMany({
        where: { squadId: parseInt(squadId as string) },
      });
      return res.json(tasks);
    }
    
    const tasks = await prisma.task.findMany();
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar tarefas' });
  }
});

// GET /api/tasks/:id - Obter detalhes de uma tarefa
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!task) {
      return res.status(404).json({ error: 'Tarefa não encontrada' });
    }
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar tarefa' });
  }
});

// POST /api/tasks - Criar nova tarefa
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title, squadId, status = 'aguardando' } = req.body;
    
    if (!title || !squadId) {
      return res.status(400).json({ error: 'Título e squadId são obrigatórios' });
    }
    
    const newTask = await prisma.task.create({
      data: {
        title,
        squadId: parseInt(squadId),
        status,
      },
    });
    
    // Emit WebSocket event
    const io = req.app.get('io');
    io.emit('task:created', newTask);
    
    res.status(201).json(newTask);
  } catch (error: any) {
    if (error.code === 'P2003') {
      return res.status(404).json({ error: 'Squad não encontrado' });
    }
    res.status(500).json({ error: 'Erro ao criar tarefa' });
  }
});

// PATCH /api/tasks/:id - Atualizar tarefa
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { title, status, order } = req.body;
    
    const task = await prisma.task.update({
      where: { id: parseInt(req.params.id) },
      data: {
        ...(title && { title }),
        ...(status && { status }),
        ...(typeof order === 'number' && { order }),
      },
    });
    
    // Emit WebSocket event
    const io = req.app.get('io');
    io.emit('task:updated', task);
    
    res.json(task);
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Tarefa não encontrada' });
    }
    res.status(500).json({ error: 'Erro ao atualizar tarefa' });
  }
});

// POST /api/tasks/reorder - Reordenar tarefas de um squad
router.post('/reorder/:squadId', async (req: Request, res: Response) => {
  try {
    const { tasks } = req.body; // Array of { id, order }
    const squadId = parseInt(req.params.squadId);
    
    if (!Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({ error: 'Array de tarefas com order é obrigatório' });
    }
    
    // Update all tasks with their new order
    const updates = await Promise.all(
      tasks.map((task: { id: number; order: number }) =>
        prisma.task.update({
          where: { id: task.id },
          data: { order: task.order },
        })
      )
    );
    
    // Emit WebSocket event
    const io = req.app.get('io');
    io.emit('tasks:reordered', { squadId, tasks: updates });
    
    res.json({ success: true, tasks: updates });
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao reordenar tarefas' });
  }
});

// POST /api/tasks/bulk-update - Atualizar múltiplas tarefas
router.post('/bulk-update', async (req: Request, res: Response) => {
  try {
    const { taskIds, status, order } = req.body;
    
    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({ error: 'Array de IDs de tarefas é obrigatório' });
    }
    
    const updates = await Promise.all(
      taskIds.map((id: number) =>
        prisma.task.update({
          where: { id },
          data: {
            ...(status && { status }),
            ...(typeof order === 'number' && { order }),
          },
        })
      )
    );
    
    // Emit WebSocket event
    const io = req.app.get('io');
    io.emit('tasks:bulk-updated', updates);
    
    res.json({ success: true, tasks: updates });
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao atualizar múltiplas tarefas' });
  }
});

// DELETE /api/tasks/bulk-delete - Deletar múltiplas tarefas
router.delete('/bulk-delete', async (req: Request, res: Response) => {
  try {
    const { taskIds } = req.body;
    
    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({ error: 'Array de IDs de tarefas é obrigatório' });
    }
    
    const deleted = await prisma.task.deleteMany({
      where: { id: { in: taskIds } },
    });
    
    // Emit WebSocket event
    const io = req.app.get('io');
    io.emit('tasks:deleted', { taskIds, count: deleted.count });
    
    res.json({ success: true, deletedCount: deleted.count });
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao deletar tarefas' });
  }
});

export default router;
