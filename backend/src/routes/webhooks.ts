/**
 * Rotas de Webhook para integração com n8n.
 *
 * n8n pode chamar estes endpoints para disparar e monitorar a geração de ebooks.
 * Configure um nó "HTTP Request" no n8n apontando para estas URLs.
 */

import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { runEbookPipeline } from '../lib/content-pipeline';

const router = Router();

// Chave simples de segurança para o webhook (configure no .env)
function validateWebhookKey(req: Request, res: Response): boolean {
  const key = req.headers['x-webhook-key'] || req.query.key;
  const expected = process.env.WEBHOOK_SECRET;
  if (expected && key !== expected) {
    res.status(401).json({ error: 'Webhook key inválida' });
    return false;
  }
  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/webhooks/n8n/generate
// Dispara o pipeline completo: cria o ebook e inicia geração em background.
//
// Body esperado (do n8n):
// {
//   "title": "Título do Ebook",
//   "topic": "Tema para geração de conteúdo",
//   "author": "Nome do Autor",
//   "targetAudience": "Descrição do público-alvo",
//   "chaptersCount": 10,
//   "wordsPerChapter": 1500,
//   "language": "pt-BR",
//   "category1": "Self-Help",
//   "category2": "Business & Money",
//   "priceUSD": 9.99
// }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/n8n/generate', async (req: Request, res: Response) => {
  if (!validateWebhookKey(req, res)) return;

  try {
    const {
      title,
      topic,
      author = 'Anônimo',
      targetAudience = 'público geral',
      chaptersCount = 10,
      wordsPerChapter = 1500,
      language = 'pt-BR',
      category1,
      category2,
      priceUSD,
      priceBRL,
    } = req.body;

    if (!title) return res.status(400).json({ error: 'Campo "title" é obrigatório' });

    // Criar o ebook no banco
    const ebook = await prisma.ebook.create({
      data: {
        title,
        topic: topic || title,
        author,
        targetAudience,
        chaptersCount: parseInt(chaptersCount),
        wordsPerChapter: parseInt(wordsPerChapter),
        language,
        category1,
        category2,
        priceUSD: priceUSD ? parseFloat(priceUSD) : null,
        priceBRL: priceBRL ? parseFloat(priceBRL) : null,
        status: 'rascunho',
        keywords: '[]',
      },
    });

    const io = req.app.get('io');

    // Responde ao n8n com o ID do ebook antes de iniciar geração
    res.status(202).json({
      success: true,
      ebookId: ebook.id,
      message: 'Ebook criado e pipeline de geração iniciado.',
      statusUrl: `/api/webhooks/n8n/status/${ebook.id}`,
      exportUrl: `/api/ebooks/${ebook.id}/export`,
    });

    // Inicia pipeline assincronamente
    runEbookPipeline(ebook.id, io).catch((err) => {
      console.error('[n8n webhook] Pipeline error:', err);
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao processar webhook', details: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/webhooks/n8n/status/:ebookId
// Verifica o status da geração (n8n pode fazer polling neste endpoint).
//
// Resposta:
// {
//   "ebookId": 1,
//   "status": "gerando" | "pronto" | "erro" | "rascunho",
//   "progress": 75,
//   "wordCount": 8500,
//   "chaptersReady": 5,
//   "exportUrl": "/api/ebooks/1/export",   (só quando status = pronto)
//   "lastLog": { "step": "chapter_5", "message": "1487 palavras geradas" }
// }
// ─────────────────────────────────────────────────────────────────────────────
router.get('/n8n/status/:ebookId', async (req: Request, res: Response) => {
  if (!validateWebhookKey(req, res)) return;

  try {
    const ebookId = parseInt(req.params.ebookId);
    const ebook = await prisma.ebook.findUnique({
      where: { id: ebookId },
      include: {
        _count: { select: { chapters: true } },
        generationLog: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });

    if (!ebook) return res.status(404).json({ error: 'Ebook não encontrado' });

    const response: any = {
      ebookId: ebook.id,
      title: ebook.title,
      status: ebook.status,
      progress: ebook.progress,
      wordCount: ebook.wordCount,
      chaptersReady: (ebook as any)._count.chapters,
      lastLog: (ebook as any).generationLog[0] || null,
    };

    if (ebook.status === 'pronto') {
      response.exportUrl = `/api/ebooks/${ebook.id}/export`;
      response.kdpChecklistUrl = `/api/ebooks/${ebook.id}/kdp-checklist`;
    }

    res.json(response);
  } catch {
    res.status(500).json({ error: 'Erro ao verificar status' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/webhooks/n8n/batch
// Dispara a geração de múltiplos ebooks em sequência.
//
// Body: { "ebooks": [ { ...campos do /generate... }, ... ] }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/n8n/batch', async (req: Request, res: Response) => {
  if (!validateWebhookKey(req, res)) return;

  try {
    const { ebooks: ebookList } = req.body;
    if (!Array.isArray(ebookList) || ebookList.length === 0) {
      return res.status(400).json({ error: 'Campo "ebooks" deve ser um array não vazio' });
    }

    if (ebookList.length > 10) {
      return res.status(400).json({ error: 'Máximo de 10 ebooks por batch' });
    }

    const io = req.app.get('io');
    const created: any[] = [];

    for (const item of ebookList) {
      const ebook = await prisma.ebook.create({
        data: {
          title: item.title || 'Ebook sem título',
          topic: item.topic || item.title,
          author: item.author || 'Anônimo',
          targetAudience: item.targetAudience || 'público geral',
          chaptersCount: parseInt(item.chaptersCount || 10),
          wordsPerChapter: parseInt(item.wordsPerChapter || 1500),
          language: item.language || 'pt-BR',
          category1: item.category1,
          category2: item.category2,
          priceUSD: item.priceUSD ? parseFloat(item.priceUSD) : null,
          status: 'rascunho',
          keywords: '[]',
        },
      });
      created.push({ ebookId: ebook.id, title: ebook.title });
    }

    res.status(202).json({
      success: true,
      message: `${created.length} ebooks criados. Iniciando geração em sequência.`,
      ebooks: created,
    });

    // Gerar em sequência para não sobrecarregar a API de LLM
    (async () => {
      for (const item of created) {
        await runEbookPipeline(item.ebookId, io).catch(console.error);
      }
    })();
  } catch (error: any) {
    res.status(500).json({ error: 'Erro no batch', details: error.message });
  }
});

export default router;
