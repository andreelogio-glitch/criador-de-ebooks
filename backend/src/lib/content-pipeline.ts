import path from 'path';
import fs from 'fs/promises';
import prisma from './prisma';
import {
  generateOutline,
  generateChapterContent,
  generateDescription,
  generateKeywords,
} from './llm';
import { generateEpub, EpubChapter } from './epub';
import { Server as IOServer } from 'socket.io';

const OUTPUT_DIR = path.join(__dirname, '../../output/ebooks');

// ─────────────────────────────────────────────────────────────────────────────
// Pipeline principal
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Executa o pipeline completo de geração de um ebook.
 * Roda de forma assíncrona e emite eventos WebSocket em cada etapa.
 */
export async function runEbookPipeline(ebookId: number, io: IOServer): Promise<void> {
  const emit = (event: string, data: any) => io.emit(event, { ebookId, ...data });

  try {
    // 1. Carregar ebook do banco
    const ebook = await prisma.ebook.findUnique({ where: { id: ebookId } });
    if (!ebook) throw new Error(`Ebook #${ebookId} não encontrado`);

    await setStatus(ebookId, 'gerando', 0);
    emit('ebook:progress', { step: 'iniciando', progress: 2, message: 'Iniciando geração...' });

    // 2. Gerar outline
    await log(ebookId, 'outline', 'running', 'Gerando estrutura do ebook...');
    emit('ebook:progress', { step: 'outline', progress: 5, message: 'Gerando estrutura do ebook com IA...' });

    const outline = await generateOutline(
      ebook.topic || ebook.title,
      ebook.chaptersCount,
      ebook.targetAudience || 'público geral',
      ebook.language
    );

    // Atualizar título e subtítulo se ainda não definidos manualmente
    if (!ebook.subtitle && outline.subtitle) {
      await prisma.ebook.update({
        where: { id: ebookId },
        data: { title: outline.title, subtitle: outline.subtitle },
      });
    }

    await log(ebookId, 'outline', 'done', `${outline.chapters.length} capítulos planejados`);
    emit('ebook:progress', { step: 'outline_done', progress: 15, message: `Estrutura pronta: ${outline.chapters.length} capítulos` });

    // 3. Gerar cada capítulo
    const totalChapters = outline.chapters.length;
    const createdChapters: EpubChapter[] = [];

    for (let i = 0; i < totalChapters; i++) {
      const chOutline = outline.chapters[i];
      const progressStart = 15 + Math.round((i / totalChapters) * 60);
      const stepName = `chapter_${i + 1}`;

      await log(ebookId, stepName, 'running', `Gerando capítulo ${i + 1}: ${chOutline.title}`);
      emit('ebook:progress', {
        step: stepName,
        progress: progressStart,
        message: `Capítulo ${i + 1}/${totalChapters}: "${chOutline.title}"`,
      });

      // Criar registro do capítulo no DB com status 'gerando'
      const chapterRecord = await prisma.chapter.create({
        data: {
          ebookId,
          title: chOutline.title,
          order: i,
          status: 'gerando',
        },
      });

      // Gerar conteúdo via LLM
      const content = await generateChapterContent(
        chOutline.title,
        chOutline.description,
        outline.title,
        ebook.targetAudience || 'público geral',
        ebook.wordsPerChapter,
        ebook.language
      );

      const wordCount = countWords(content);

      // Salvar conteúdo
      await prisma.chapter.update({
        where: { id: chapterRecord.id },
        data: { content, status: 'pronto', wordCount },
      });

      createdChapters.push({
        id: chapterRecord.id,
        title: chOutline.title,
        content,
        order: i,
      });

      await log(ebookId, stepName, 'done', `${wordCount} palavras geradas`);

      // Atualizar progresso total do ebook
      const totalWords = createdChapters.reduce((sum, c) => sum + countWords(c.content), 0);
      await prisma.ebook.update({
        where: { id: ebookId },
        data: { progress: progressStart, wordCount: totalWords },
      });
    }

    // 4. Gerar descrição e keywords
    emit('ebook:progress', { step: 'metadata', progress: 78, message: 'Gerando metadados para Amazon KDP...' });

    const description = await generateDescription(
      outline.title,
      outline.subtitle,
      outline.chapters.map((c) => c.title),
      ebook.targetAudience || 'público geral',
      ebook.language
    );

    const keywords = await generateKeywords(outline.title, description, ebook.topic || ebook.title);

    const aiDisclosure =
      'Este livro foi criado com o auxílio de inteligência artificial generativa. O autor revisou e aprovou o conteúdo final. Conforme exigido pela Amazon KDP, declaramos o uso de IA na criação deste conteúdo.';

    await prisma.ebook.update({
      where: { id: ebookId },
      data: {
        description,
        keywords: JSON.stringify(keywords),
        aiDisclosure,
        subtitle: outline.subtitle,
        title: outline.title,
      },
    });

    // 5. Gerar EPUB
    await log(ebookId, 'epub_export', 'running', 'Gerando arquivo EPUB...');
    emit('ebook:progress', { step: 'epub', progress: 85, message: 'Gerando arquivo EPUB 3...' });

    const finalEbook = await prisma.ebook.findUnique({ where: { id: ebookId } });
    if (!finalEbook) throw new Error('Ebook não encontrado após geração');

    const epubBuffer = await generateEpub(
      {
        title: finalEbook.title,
        subtitle: finalEbook.subtitle || undefined,
        author: finalEbook.author,
        description: finalEbook.description || undefined,
        language: finalEbook.language,
        keywords: JSON.parse(finalEbook.keywords || '[]'),
        aiGenerated: finalEbook.aiGenerated,
        aiDisclosure: finalEbook.aiDisclosure || undefined,
      },
      createdChapters
    );

    // Salvar EPUB em disco
    const ebookDir = path.join(OUTPUT_DIR, String(ebookId));
    await fs.mkdir(ebookDir, { recursive: true });
    const epubFileName = `${sanitizeFilename(finalEbook.title)}.epub`;
    const epubPath = path.join(ebookDir, epubFileName);
    await fs.writeFile(epubPath, epubBuffer);

    // 6. Finalizar
    const totalWordCount = createdChapters.reduce((sum, c) => sum + countWords(c.content), 0);

    await prisma.ebook.update({
      where: { id: ebookId },
      data: {
        status: 'pronto',
        progress: 100,
        epubPath,
        wordCount: totalWordCount,
      },
    });

    await log(ebookId, 'epub_export', 'done', `EPUB salvo: ${epubFileName}`);

    emit('ebook:generated', {
      step: 'concluido',
      progress: 100,
      message: `Ebook gerado com sucesso! ${totalWordCount} palavras, ${createdChapters.length} capítulos.`,
      epubReady: true,
      wordCount: totalWordCount,
      chaptersCount: createdChapters.length,
    });
  } catch (error: any) {
    console.error(`[Pipeline] Erro no ebook #${ebookId}:`, error);

    await prisma.ebook.update({
      where: { id: ebookId },
      data: { status: 'erro' },
    }).catch(() => {});

    await log(ebookId, 'error', 'error', error.message).catch(() => {});

    emit('ebook:error', {
      message: `Erro na geração: ${error.message}`,
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers internos
// ─────────────────────────────────────────────────────────────────────────────

async function setStatus(ebookId: number, status: string, progress: number) {
  await prisma.ebook.update({ where: { id: ebookId }, data: { status, progress } });
}

async function log(ebookId: number, step: string, status: string, message?: string) {
  await prisma.generationLog.create({ data: { ebookId, step, status, message } });
}

function countWords(text: string): number {
  return text
    .replace(/[#*`\[\]()_~>]/g, '')
    .split(/\s+/)
    .filter(Boolean).length;
}

function sanitizeFilename(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .substring(0, 60);
}
