import OpenAI from 'openai';

// OpenRouter é compatível com a API da OpenAI.
// Modelos Gemma disponíveis no OpenRouter: google/gemma-3-27b-it, google/gemma-2-27b-it, etc.
const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultHeaders: {
    'HTTP-Referer': 'https://github.com/criador-de-ebooks',
    'X-Title': 'Criador de Ebooks Amazon KDP',
  },
});

const MODEL = process.env.OPENROUTER_MODEL || 'google/gemma-3-27b-it';
const HAS_API_KEY = !!process.env.OPENROUTER_API_KEY;

// ─────────────────────────────────────────────────────────────────────────────
// Tipos
// ─────────────────────────────────────────────────────────────────────────────

export interface ChapterOutline {
  title: string;
  description: string;
}

export interface EbookOutline {
  title: string;
  subtitle: string;
  chapters: ChapterOutline[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper: chamada ao modelo
// ─────────────────────────────────────────────────────────────────────────────

async function chat(prompt: string, maxTokens = 2048): Promise<string> {
  const response = await client.chat.completions.create({
    model: MODEL,
    max_tokens: maxTokens,
    messages: [{ role: 'user', content: prompt }],
  });
  return response.choices[0]?.message?.content || '';
}

// ─────────────────────────────────────────────────────────────────────────────
// Funções de geração
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Gera o outline completo do ebook (títulos e descrições dos capítulos).
 */
export async function generateOutline(
  topic: string,
  chaptersCount: number,
  targetAudience: string,
  language: string = 'pt-BR'
): Promise<EbookOutline> {
  if (!HAS_API_KEY) return mockOutline(topic, chaptersCount);

  const langLabel = language === 'pt-BR' ? 'português brasileiro' : language;

  const prompt = `Você é um especialista em criação de ebooks best-sellers. Crie um outline detalhado para um ebook sobre o tema abaixo.

Tema: ${topic}
Público-alvo: ${targetAudience}
Número de capítulos: ${chaptersCount}
Idioma: ${langLabel}

Responda APENAS com JSON válido neste formato exato (sem texto antes ou depois):
{
  "title": "Título Principal do Ebook",
  "subtitle": "Subtítulo Complementar",
  "chapters": [
    { "title": "Título do Capítulo", "description": "Uma frase descrevendo o conteúdo" }
  ]
}`;

  const text = await chat(prompt, 1500);
  const json = extractJSON(text);
  return JSON.parse(json) as EbookOutline;
}

/**
 * Gera o conteúdo completo de um capítulo em Markdown.
 */
export async function generateChapterContent(
  chapterTitle: string,
  chapterDescription: string,
  ebookTitle: string,
  targetAudience: string,
  wordsTarget: number,
  language: string = 'pt-BR'
): Promise<string> {
  if (!HAS_API_KEY) return mockChapterContent(chapterTitle, wordsTarget);

  const langLabel = language === 'pt-BR' ? 'português brasileiro' : language;

  const prompt = `Você é um escritor profissional especializado em ebooks educativos e práticos.

Escreva o conteúdo completo do capítulo abaixo em ${langLabel}.

Ebook: "${ebookTitle}"
Capítulo: "${chapterTitle}"
Descrição: ${chapterDescription}
Público-alvo: ${targetAudience}
Extensão alvo: aproximadamente ${wordsTarget} palavras

Regras:
- Escreva em Markdown (use ## para subseções, **negrito** para termos importantes, listas quando apropriado)
- Comece direto no conteúdo, sem repetir o título do capítulo
- Inclua exemplos práticos, analogias e insights acionáveis
- Termine com parágrafo de conclusão/transição
- Conteúdo 100% original, tom conversacional e engajante`;

  return await chat(prompt, 4096);
}

/**
 * Gera a descrição/sinopse do ebook para a Amazon KDP.
 */
export async function generateDescription(
  title: string,
  subtitle: string,
  chapterTitles: string[],
  targetAudience: string,
  language: string = 'pt-BR'
): Promise<string> {
  if (!HAS_API_KEY) return mockDescription(title);

  const langLabel = language === 'pt-BR' ? 'português brasileiro' : language;

  const prompt = `Escreva uma descrição de vendas para Amazon KDP em ${langLabel}. Máximo 4000 caracteres. Use HTML básico (suportado pelo KDP): <b>, <i>, <ul>, <li>.

Ebook: "${title}: ${subtitle}"
Público-alvo: ${targetAudience}
Capítulos: ${chapterTitles.slice(0, 5).join(', ')}...

A descrição deve:
1. Começar com um gancho poderoso (problema que o leitor tem)
2. Apresentar o ebook como solução
3. Listar 3-5 benefícios principais em <ul><li>
4. Terminar com chamada para ação`;

  return await chat(prompt, 1200);
}

/**
 * Gera as 7 keywords para Amazon KDP.
 */
export async function generateKeywords(
  title: string,
  description: string,
  topic: string
): Promise<string[]> {
  if (!HAS_API_KEY) return mockKeywords(topic);

  const prompt = `Gere exatamente 7 keywords/frases-chave para Amazon KDP para o ebook abaixo.

Título: "${title}"
Tema: ${topic}
Descrição (resumo): ${description.substring(0, 300)}

Regras:
- Cada keyword pode ser uma frase de até 5 palavras
- Priorize termos com alta intenção de compra
- Inclua variações do tema principal
- Não repita palavras que já estão no título

Responda APENAS com JSON (sem texto antes ou depois): ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5", "keyword6", "keyword7"]`;

  const text = await chat(prompt, 300);
  const json = extractJSON(text);
  return JSON.parse(json) as string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Mocks (quando OPENROUTER_API_KEY não está configurada)
// ─────────────────────────────────────────────────────────────────────────────

function mockOutline(topic: string, chaptersCount: number): EbookOutline {
  const templates = [
    'Introdução ao Tema',
    'Fundamentos Essenciais',
    'Estratégias Práticas',
    'Ferramentas e Recursos',
    'Casos de Uso Reais',
    'Erros Comuns e Como Evitá-los',
    'Técnicas Avançadas',
    'Implementação Passo a Passo',
    'Métricas e Resultados',
    'Próximos Passos e Conclusão',
  ];
  return {
    title: `Guia Completo: ${topic}`,
    subtitle: `Tudo que você precisa saber para dominar ${topic}`,
    chapters: Array.from({ length: chaptersCount }, (_, i) => ({
      title: templates[i] || `Capítulo ${i + 1}: ${topic}`,
      description: `Conteúdo essencial sobre ${topic} — aspecto ${i + 1}.`,
    })),
  };
}

function mockChapterContent(chapterTitle: string, wordsTarget: number): string {
  const sections = Math.ceil(wordsTarget / 250);
  let content = `## Visão Geral\n\nEste é o conteúdo placeholder do capítulo **${chapterTitle}**. Configure **OPENROUTER_API_KEY** no \`.env\` para gerar conteúdo real com Gemma.\n\n`;
  for (let i = 1; i <= Math.min(sections, 5); i++) {
    content += `## Seção ${i}\n\nConteúdo da seção ${i}. Este texto seria substituído por conteúdo original gerado pelo modelo ${MODEL} quando a API key estiver configurada.\n\n`;
  }
  content += `## Conclusão\n\nEste capítulo cobriu os pontos principais. No próximo capítulo, aprofundaremos ainda mais.\n`;
  return content;
}

function mockDescription(title: string): string {
  return `<b>Transforme sua vida com "${title}"</b>\n\n<i>Você está pronto para dar o próximo passo?</i>\n\nEste ebook foi criado para quem busca resultados reais e práticos.\n\n<b>O que você vai aprender:</b>\n<ul>\n<li>Fundamentos essenciais do tema</li>\n<li>Estratégias comprovadas por especialistas</li>\n<li>Como evitar os erros mais comuns</li>\n<li>Técnicas avançadas para resultados superiores</li>\n</ul>\n\n<b>Comece agora!</b>`;
}

function mockKeywords(topic: string): string[] {
  return [
    topic,
    `guia ${topic}`,
    `como aprender ${topic}`,
    `${topic} para iniciantes`,
    `${topic} completo`,
    `${topic} passo a passo`,
    `estratégias ${topic}`,
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
// Utilitário
// ─────────────────────────────────────────────────────────────────────────────

function extractJSON(text: string): string {
  const codeBlock = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlock) return codeBlock[1].trim();
  const obj = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  if (obj) return obj[1];
  return text.trim();
}
