import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';

const router = Router();

interface TemplateTask {
  title: string;
  status?: string;
}

// GET /api/templates - Listar todos os templates
router.get('/', async (req: Request, res: Response) => {
  try {
    const { category } = req.query;

    let templates = await prisma.template.findMany();

    // Filter by category if provided
    if (category) {
      templates = templates.filter((t) => t.category === category);
    }

    // Parse tasks JSON
    const parsedTemplates = templates.map((t) => ({
      ...t,
      tasks: JSON.parse(t.tasks),
    }));

    res.json(parsedTemplates);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar templates' });
  }
});

// GET /api/templates/:id - Obter detalhes de um template
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const template = await prisma.template.findUnique({
      where: { id: parseInt(req.params.id) },
    });

    if (!template) {
      return res.status(404).json({ error: 'Template não encontrado' });
    }

    res.json({
      ...template,
      tasks: JSON.parse(template.tasks),
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar template' });
  }
});

// POST /api/templates - Criar novo template
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, description, icon = '📋', category = 'geral', tasks = [] } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Nome do template é obrigatório' });
    }

    // Validate tasks array
    if (!Array.isArray(tasks)) {
      return res.status(400).json({ error: 'Tasks deve ser um array' });
    }

    // Validate each task
    for (const task of tasks) {
      if (!task.title) {
        return res.status(400).json({ error: 'Cada tarefa deve ter um título' });
      }
    }

    const template = await prisma.template.create({
      data: {
        name,
        description,
        icon,
        category,
        tasks: JSON.stringify(tasks),
      },
    });

    res.status(201).json({
      ...template,
      tasks: JSON.parse(template.tasks),
    });
  } catch (error: any) {
    console.error('Erro ao criar template:', error);
    res.status(500).json({ error: 'Erro ao criar template' });
  }
});

// PATCH /api/templates/:id - Atualizar template
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { name, description, icon, category, tasks } = req.body;

    // Validate tasks if provided
    if (tasks !== undefined) {
      if (!Array.isArray(tasks)) {
        return res.status(400).json({ error: 'Tasks deve ser um array' });
      }
      for (const task of tasks) {
        if (!task.title) {
          return res.status(400).json({ error: 'Cada tarefa deve ter um título' });
        }
      }
    }

    const template = await prisma.template.update({
      where: { id: parseInt(req.params.id) },
      data: {
        ...(name && { name }),
        ...(description && { description }),
        ...(icon && { icon }),
        ...(category && { category }),
        ...(tasks && { tasks: JSON.stringify(tasks) }),
      },
    });

    res.json({
      ...template,
      tasks: JSON.parse(template.tasks),
    });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Template não encontrado' });
    }
    res.status(500).json({ error: 'Erro ao atualizar template' });
  }
});

// DELETE /api/templates/:id - Deletar template
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const template = await prisma.template.delete({
      where: { id: parseInt(req.params.id) },
    });

    res.json({ message: 'Template deletado com sucesso' });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Template não encontrado' });
    }
    res.status(500).json({ error: 'Erro ao deletar template' });
  }
});

export default router;
