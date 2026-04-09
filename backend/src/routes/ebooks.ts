import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import prisma from '../lib/prisma';
import { runEbookPipeline } from '../lib/content-pipeline';

const router = Router();

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/ebooks — Listar todos os ebooks
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    const ebooks = await prisma.ebook.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { chapters: true } } },
    });
    res.json(ebooks);
  } catch {
    res.status(500).json({ error: 'Erro ao buscar ebooks' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/ebooks/:id — Detalhes de um ebook com capítulos e logs
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const ebook = await prisma.ebook.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        chapters: { orderBy: { order: 'asc' } },
        generationLog: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
    if (!ebook) return res.status(404).json({ error: 'Ebook não encontrado' });
    res.json(ebook);
  } catch {
    res.status(500).json({ error: 'Erro ao buscar ebook' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/ebooks — Criar rascunho de ebook (sem geração)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      title,
      subtitle,
      author = 'Anônimo',
      topic,
      targetAudience = 'público geral',
      language = 'pt-BR',
      chaptersCount = 10,
      wordsPerChapter = 1500,
      category1,
      category2,
      priceUSD,
      priceBRL,
    } = req.body;

    if (!title) return res.status(400).json({ error: 'Título é obrigatório' });

    const ebook = await prisma.ebook.create({
      data: {
        title,
        subtitle,
        author,
        topic: topic || title,
        targetAudience,
        language,
        chaptersCount: parseInt(chaptersCount),
        wordsPerChapter: parseInt(wordsPerChapter),
        category1,
        category2,
        priceUSD: priceUSD ? parseFloat(priceUSD) : null,
        priceBRL: priceBRL ? parseFloat(priceBRL) : null,
        status: 'rascunho',
        keywords: '[]',
      },
    });

    const io = req.app.get('io');
    io.emit('ebook:created', ebook);

    res.status(201).json(ebook);
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao criar ebook', details: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/ebooks/:id — Atualizar metadados
// ─────────────────────────────────────────────────────────────────────────────
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const {
      title, subtitle, author, description, keywords,
      category1, category2, priceUSD, priceBRL,
      targetAudience, chaptersCount, wordsPerChapter, language,
    } = req.body;

    const data: any = {};
    if (title !== undefined) data.title = title;
    if (subtitle !== undefined) data.subtitle = subtitle;
    if (author !== undefined) data.author = author;
    if (description !== undefined) data.description = description;
    if (keywords !== undefined) data.keywords = JSON.stringify(keywords);
    if (category1 !== undefined) data.category1 = category1;
    if (category2 !== undefined) data.category2 = category2;
    if (priceUSD !== undefined) data.priceUSD = parseFloat(priceUSD);
    if (priceBRL !== undefined) data.priceBRL = parseFloat(priceBRL);
    if (targetAudience !== undefined) data.targetAudience = targetAudience;
    if (chaptersCount !== undefined) data.chaptersCount = parseInt(chaptersCount);
    if (wordsPerChapter !== undefined) data.wordsPerChapter = parseInt(wordsPerChapter);
    if (language !== undefined) data.language = language;

    const ebook = await prisma.ebook.update({
      where: { id: parseInt(req.params.id) },
      data,
    });

    res.json(ebook);
  } catch (error: any) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Ebook não encontrado' });
    res.status(500).json({ error: 'Erro ao atualizar ebook' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/ebooks/:id — Deletar ebook
// ─────────────────────────────────────────────────────────────────────────────
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await prisma.ebook.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ message: 'Ebook deletado com sucesso' });
  } catch (error: any) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Ebook não encontrado' });
    res.status(500).json({ error: 'Erro ao deletar ebook' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/ebooks/:id/generate — Iniciar pipeline de geração (async)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/:id/generate', async (req: Request, res: Response) => {
  try {
    const ebookId = parseInt(req.params.id);
    const ebook = await prisma.ebook.findUnique({ where: { id: ebookId } });

    if (!ebook) return res.status(404).json({ error: 'Ebook não encontrado' });
    if (ebook.status === 'gerando') {
      return res.status(409).json({ error: 'Ebook já está sendo gerado' });
    }

    const io = req.app.get('io');

    // Responde imediatamente — pipeline roda em background
    res.json({
      message: 'Geração iniciada. Acompanhe o progresso via WebSocket.',
      ebookId,
      status: 'gerando',
    });

    // Executa pipeline sem await (fire-and-forget)
    runEbookPipeline(ebookId, io).catch((err) => {
      console.error('[generate route] Pipeline error:', err);
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao iniciar geração', details: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/ebooks/:id/export — Download do EPUB gerado
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:id/export', async (req: Request, res: Response) => {
  try {
    const ebook = await prisma.ebook.findUnique({ where: { id: parseInt(req.params.id) } });

    if (!ebook) return res.status(404).json({ error: 'Ebook não encontrado' });
    if (!ebook.epubPath || !fs.existsSync(ebook.epubPath)) {
      return res.status(404).json({ error: 'EPUB ainda não gerado. Execute /generate primeiro.' });
    }

    const filename = path.basename(ebook.epubPath);
    res.setHeader('Content-Type', 'application/epub+zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    fs.createReadStream(ebook.epubPath).pipe(res);
  } catch {
    res.status(500).json({ error: 'Erro ao exportar EPUB' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/ebooks/:id/kdp-checklist — Checklist de conformidade com a Amazon
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:id/kdp-checklist', async (req: Request, res: Response) => {
  try {
    const ebook = await prisma.ebook.findUnique({
      where: { id: parseInt(req.params.id) },
      include: { _count: { select: { chapters: true } } },
    });

    if (!ebook) return res.status(404).json({ error: 'Ebook não encontrado' });

    const keywords = JSON.parse(ebook.keywords || '[]') as string[];

    const checklist = [
      { item: 'Título definido', ok: !!ebook.title, detail: ebook.title || 'Pendente' },
      { item: 'Autor definido', ok: !!ebook.author && ebook.author !== 'Anônimo', detail: ebook.author },
      { item: 'Descrição (até 4000 chars)', ok: !!ebook.description && ebook.description.length <= 4000, detail: ebook.description ? `${ebook.description.length} caracteres` : 'Pendente' },
      { item: '7 keywords definidas', ok: keywords.length === 7, detail: `${keywords.length}/7 keywords` },
      { item: 'Categoria BISAC 1', ok: !!ebook.category1, detail: ebook.category1 || 'Pendente' },
      { item: 'Categoria BISAC 2', ok: !!ebook.category2, detail: ebook.category2 || 'Pendente' },
      { item: 'Conteúdo gerado (capítulos)', ok: (ebook as any)._count.chapters > 0, detail: `${(ebook as any)._count.chapters} capítulos` },
      { item: 'EPUB exportado', ok: !!ebook.epubPath, detail: ebook.epubPath ? 'Pronto' : 'Pendente' },
      { item: 'Disclosure de IA (obrigatório KDP)', ok: ebook.aiGenerated ? !!ebook.aiDisclosure : true, detail: ebook.aiDisclosure || (ebook.aiGenerated ? 'Pendente' : 'N/A') },
      { item: 'Preço USD configurado', ok: !!ebook.priceUSD, detail: ebook.priceUSD ? `$${ebook.priceUSD}` : 'Pendente' },
      { item: 'Contagem mínima de palavras (2500+)', ok: ebook.wordCount >= 2500, detail: `${ebook.wordCount} palavras` },
    ];

    const score = checklist.filter((c) => c.ok).length;

    res.json({
      ebookId: ebook.id,
      title: ebook.title,
      status: ebook.status,
      score: `${score}/${checklist.length}`,
      readyToPublish: score === checklist.length,
      checklist,
    });
  } catch {
    res.status(500).json({ error: 'Erro ao gerar checklist KDP' });
  }
});

export default router;
