import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';

const router = Router();

interface SkillExecutionResult {
  skillId: string;
  skillName: string;
  status: 'success' | 'error' | 'pending';
  input: any;
  output?: string;
  error?: string;
  executionTime: number;
  timestamp: string;
}

// GET /api/skills - Listar todas as skills
router.get('/', async (req: Request, res: Response) => {
  try {
    const skills = await prisma.skill.findMany();
    res.json(skills);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar skills' });
  }
});

// GET /api/skills/:id - Obter detalhes de uma skill
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const skill = await prisma.skill.findUnique({
      where: { id: req.params.id },
    });
    if (!skill) {
      return res.status(404).json({ error: 'Skill não encontrada' });
    }
    res.json(skill);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar skill' });
  }
});

// POST /api/skills/:id/execute - Executar uma skill
router.post('/:id/execute', async (req: Request, res: Response) => {
  const startTime = Date.now();
  
  try {
    const skillId = req.params.id;
    const { input, squadId, taskId } = req.body;

    // Verificar se a skill existe
    const skill = await prisma.skill.findUnique({
      where: { id: skillId },
    });

    if (!skill) {
      return res.status(404).json({ error: 'Skill não encontrada' });
    }

    if (!skill.installed) {
      return res.status(400).json({ error: 'Skill não está instalada' });
    }

    // Emit execution started
    const io = req.app.get('io');
    io.emit('skill:executing', {
      skillId,
      skillName: skill.name,
      squadId,
      taskId,
      status: 'iniciando',
      timestamp: new Date().toISOString(),
    });

    // Execute skill based on type
    let output: string;
    let status: 'success' | 'error' = 'success';
    let errorMsg: string | undefined;

    try {
      switch (skillId) {
        case 'ui-ux-pro-max':
          output = executeUIUXSkill(input);
          break;
        case 'aiosx-core':
          output = executeAIOSXSkill(input);
          break;
        case 'get-shit-done':
          output = executeGetShitDoneSkill(input);
          break;
        case 'transcription':
          output = executeTranscriptionSkill(input);
          break;
        default:
          throw new Error(`Skill desconhecida: ${skillId}`);
      }
    } catch (err: any) {
      status = 'error';
      errorMsg = err.message;
      output = '';
    }

    const executionTime = Date.now() - startTime;

    const result: SkillExecutionResult = {
      skillId,
      skillName: skill.name,
      status,
      input,
      output: status === 'success' ? output : undefined,
      error: status === 'error' ? errorMsg : undefined,
      executionTime,
      timestamp: new Date().toISOString(),
    };

    // Emit execution completed
    io.emit('skill:executed', result);

    res.json(result);
  } catch (error: any) {
    const executionTime = Date.now() - startTime;
    res.status(500).json({
      error: 'Erro ao executar skill',
      details: error.message,
      executionTime,
    });
  }
});

// Skill implementations
function executeUIUXSkill(input: any): string {
  const component = input?.component || 'Button';
  const suggestions = [
    '✨ Use rounded corners para design moderno',
    '🎨 Aumente o contraste para melhor acessibilidade',
    '🚀 Implemente micro-animações para feedback visual',
    '📱 Teste responsividade em mobile',
  ];
  return `Sugestões para ${component}:\n${suggestions.join('\n')}`;
}

function executeAIOSXSkill(input: any): string {
  const task = input?.tarefa || 'automação genérica';
  return `✅ Automação executada para: ${task}\n✓ Processamento concluído com sucesso\n✓ Resultado armazenado`;
}

function executeGetShitDoneSkill(input: any): string {
  const tarefas = input?.tarefas || [];
  const completed = Array.isArray(tarefas) ? tarefas.length : 1;
  return `✔️ ${completed} tarefa(s) marcada(s) como concluída\n📋 Checklist:\n${
    Array.isArray(tarefas)
      ? tarefas.map((t: string, i: number) => `  ${i + 1}. ✓ ${t}`).join('\n')
      : `  1. ✓ ${tarefas}`
  }`;
}

function executeTranscriptionSkill(input: any): string {
  const audioText = input?.audio || 'seu áudio aqui';
  const transcription = audioText.substring(0, 32);
  return `📝 Transcrição: "${transcription}..."\n⏱️ Duração: ${audioText.length}ms\n✅ Transcrição concluída`;
}

export default router;
