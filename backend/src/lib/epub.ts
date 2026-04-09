import JSZip from 'jszip';
import { marked } from 'marked';

// ─────────────────────────────────────────────────────────────────────────────
// Tipos
// ─────────────────────────────────────────────────────────────────────────────

export interface EpubChapter {
  id: number;
  title: string;
  content: string; // Markdown
  order: number;
}

export interface EpubMetadata {
  title: string;
  subtitle?: string;
  author: string;
  description?: string;
  language: string;
  keywords: string[];
  aiGenerated: boolean;
  aiDisclosure?: string;
  coverImageBase64?: string; // Base64 da imagem de capa (JPEG)
}

// ─────────────────────────────────────────────────────────────────────────────
// Gerador EPUB 3
// ─────────────────────────────────────────────────────────────────────────────

export async function generateEpub(
  metadata: EpubMetadata,
  chapters: EpubChapter[]
): Promise<Buffer> {
  const zip = new JSZip();
  const uid = `ebook-${Date.now()}`;
  const sortedChapters = [...chapters].sort((a, b) => a.order - b.order);

  // ── mimetype (deve ser o primeiro arquivo, sem compressão) ──────────────────
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  // ── META-INF/container.xml ─────────────────────────────────────────────────
  zip.folder('META-INF')!.file('container.xml', containerXml());

  // ── OEBPS ──────────────────────────────────────────────────────────────────
  const oebps = zip.folder('OEBPS')!;

  // CSS
  oebps.folder('styles')!.file('main.css', mainCss());

  // Capa (se fornecida)
  let hasCover = false;
  if (metadata.coverImageBase64) {
    try {
      const coverBuffer = Buffer.from(metadata.coverImageBase64, 'base64');
      oebps.folder('images')!.file('cover.jpg', coverBuffer, { binary: true });
      hasCover = true;
    } catch {}
  }

  // Capítulos convertidos de Markdown para XHTML
  const chapterFiles: { id: string; title: string; file: string }[] = [];
  for (const ch of sortedChapters) {
    const fileId = `chapter_${String(ch.order + 1).padStart(3, '0')}`;
    const fileName = `chapters/${fileId}.xhtml`;
    const htmlContent = markdownToHtml(ch.content);
    oebps.file(fileName, chapterXhtml(ch.title, htmlContent));
    chapterFiles.push({ id: fileId, title: ch.title, file: fileName });
  }

  // Página de capa (se imagem existir)
  if (hasCover) {
    oebps.file('cover.xhtml', coverPageXhtml(metadata.title));
  }

  // Página de copyright / disclosure de IA
  oebps.file('copyright.xhtml', copyrightXhtml(metadata));

  // nav.xhtml — EPUB 3 navigation document
  oebps.file('nav.xhtml', navXhtml(metadata.title, chapterFiles, hasCover));

  // toc.ncx — EPUB 2 compatibility
  oebps.file('toc.ncx', tocNcx(uid, metadata.title, metadata.author, chapterFiles, hasCover));

  // content.opf — package document (deve vir por último para garantir manifest completo)
  oebps.file('content.opf', contentOpf(uid, metadata, chapterFiles, hasCover));

  // ── Gerar ZIP ──────────────────────────────────────────────────────────────
  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    mimeType: 'application/epub+zip',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });

  return buffer;
}

// ─────────────────────────────────────────────────────────────────────────────
// Templates de arquivos EPUB
// ─────────────────────────────────────────────────────────────────────────────

function containerXml(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
}

function contentOpf(
  uid: string,
  meta: EpubMetadata,
  chapters: { id: string; title: string; file: string }[],
  hasCover: boolean
): string {
  const now = new Date().toISOString().split('T')[0];
  const keywordsStr = meta.keywords.join(', ');

  const manifestItems: string[] = [
    `    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
    `    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
    `    <item id="css" href="styles/main.css" media-type="text/css"/>`,
    `    <item id="copyright" href="copyright.xhtml" media-type="application/xhtml+xml"/>`,
  ];

  if (hasCover) {
    manifestItems.push(
      `    <item id="cover-image" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>`,
      `    <item id="cover-page" href="cover.xhtml" media-type="application/xhtml+xml"/>`
    );
  }

  for (const ch of chapters) {
    manifestItems.push(
      `    <item id="${ch.id}" href="${ch.file}" media-type="application/xhtml+xml"/>`
    );
  }

  const spineItems: string[] = [];
  if (hasCover) spineItems.push(`    <itemref idref="cover-page"/>`);
  spineItems.push(`    <itemref idref="copyright"/>`);
  for (const ch of chapters) {
    spineItems.push(`    <itemref idref="${ch.id}"/>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<package version="3.0" xmlns="http://www.idpf.org/2007/opf" unique-identifier="uid" xml:lang="${meta.language}">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">
    <dc:identifier id="uid">${uid}</dc:identifier>
    <dc:title>${escapeXml(meta.title)}${meta.subtitle ? ': ' + escapeXml(meta.subtitle) : ''}</dc:title>
    <dc:creator>${escapeXml(meta.author)}</dc:creator>
    <dc:language>${meta.language}</dc:language>
    <dc:date>${now}</dc:date>
    ${meta.description ? `<dc:description>${escapeXml(meta.description)}</dc:description>` : ''}
    ${keywordsStr ? `<dc:subject>${escapeXml(keywordsStr)}</dc:subject>` : ''}
    <dc:rights>Copyright ${new Date().getFullYear()} ${escapeXml(meta.author)}</dc:rights>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')}</meta>
    ${hasCover ? '<meta name="cover" content="cover-image"/>' : ''}
  </metadata>
  <manifest>
${manifestItems.join('\n')}
  </manifest>
  <spine toc="ncx">
${spineItems.join('\n')}
  </spine>
</package>`;
}

function navXhtml(
  title: string,
  chapters: { id: string; title: string; file: string }[],
  hasCover: boolean
): string {
  const items: string[] = [];
  if (hasCover) items.push(`      <li><a href="cover.xhtml">Capa</a></li>`);
  items.push(`      <li><a href="copyright.xhtml">Copyright</a></li>`);
  for (const ch of chapters) {
    items.push(`      <li><a href="${ch.file}">${escapeXml(ch.title)}</a></li>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="pt-BR">
<head>
  <meta charset="UTF-8"/>
  <title>${escapeXml(title)}</title>
  <link rel="stylesheet" href="styles/main.css"/>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Índice</h1>
    <ol>
${items.join('\n')}
    </ol>
  </nav>
</body>
</html>`;
}

function tocNcx(
  uid: string,
  title: string,
  author: string,
  chapters: { id: string; title: string; file: string }[],
  hasCover: boolean
): string {
  let playOrder = 1;
  const navPoints: string[] = [];

  if (hasCover) {
    navPoints.push(`  <navPoint id="cover-np" playOrder="${playOrder++}">
    <navLabel><text>Capa</text></navLabel>
    <content src="cover.xhtml"/>
  </navPoint>`);
  }

  navPoints.push(`  <navPoint id="copyright-np" playOrder="${playOrder++}">
    <navLabel><text>Copyright</text></navLabel>
    <content src="copyright.xhtml"/>
  </navPoint>`);

  for (const ch of chapters) {
    navPoints.push(`  <navPoint id="${ch.id}-np" playOrder="${playOrder++}">
    <navLabel><text>${escapeXml(ch.title)}</text></navLabel>
    <content src="${ch.file}"/>
  </navPoint>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
<head>
  <meta name="dtb:uid" content="${uid}"/>
  <meta name="dtb:depth" content="1"/>
  <meta name="dtb:totalPageCount" content="0"/>
  <meta name="dtb:maxPageNumber" content="0"/>
</head>
<docTitle><text>${escapeXml(title)}</text></docTitle>
<docAuthor><text>${escapeXml(author)}</text></docAuthor>
<navMap>
${navPoints.join('\n')}
</navMap>
</ncx>`;
}

function chapterXhtml(title: string, htmlContent: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="pt-BR">
<head>
  <meta charset="UTF-8"/>
  <title>${escapeXml(title)}</title>
  <link rel="stylesheet" href="../styles/main.css"/>
</head>
<body>
  <section class="chapter">
    <h1 class="chapter-title">${escapeXml(title)}</h1>
    ${htmlContent}
  </section>
</body>
</html>`;
}

function coverPageXhtml(title: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="pt-BR">
<head>
  <meta charset="UTF-8"/>
  <title>Capa</title>
  <link rel="stylesheet" href="styles/main.css"/>
</head>
<body class="cover-page">
  <div class="cover-container">
    <img src="images/cover.jpg" alt="${escapeXml(title)}" class="cover-image"/>
  </div>
</body>
</html>`;
}

function copyrightXhtml(meta: EpubMetadata): string {
  const year = new Date().getFullYear();
  const disclosure = meta.aiGenerated
    ? meta.aiDisclosure ||
      'Este livro foi criado com o auxílio de inteligência artificial. O conteúdo foi revisado pelo autor.'
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="pt-BR">
<head>
  <meta charset="UTF-8"/>
  <title>Copyright</title>
  <link rel="stylesheet" href="styles/main.css"/>
</head>
<body>
  <section class="copyright-page">
    <h2>${escapeXml(meta.title)}</h2>
    ${meta.subtitle ? `<p class="subtitle">${escapeXml(meta.subtitle)}</p>` : ''}
    <p><strong>Autor:</strong> ${escapeXml(meta.author)}</p>
    <p>Copyright © ${year} ${escapeXml(meta.author)}. Todos os direitos reservados.</p>
    <p>Nenhuma parte desta publicação pode ser reproduzida, distribuída ou transmitida em qualquer forma ou por qualquer meio sem a permissão prévia por escrito do autor.</p>
    ${disclosure ? `<p class="ai-disclosure"><em>${escapeXml(disclosure)}</em></p>` : ''}
    ${
      meta.keywords.length > 0
        ? `<p class="keywords"><strong>Palavras-chave:</strong> ${escapeXml(meta.keywords.join(', '))}</p>`
        : ''
    }
  </section>
</body>
</html>`;
}

function mainCss(): string {
  return `/* Criador de Ebooks — KDP Stylesheet */

body {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 1em;
  line-height: 1.7;
  color: #1a1a1a;
  margin: 0;
  padding: 0;
}

/* Capa */
.cover-page { margin: 0; padding: 0; }
.cover-container { text-align: center; margin: 0; padding: 0; }
.cover-image { max-width: 100%; height: auto; display: block; margin: 0 auto; }

/* Copyright */
.copyright-page {
  text-align: center;
  margin: 3em auto;
  max-width: 80%;
}
.ai-disclosure {
  margin-top: 2em;
  font-size: 0.85em;
  color: #555;
  border-top: 1px solid #ccc;
  padding-top: 1em;
}
.keywords { font-size: 0.8em; color: #666; }

/* Capítulos */
.chapter { margin: 0; padding: 1em 1.5em; }
.chapter-title {
  font-size: 1.8em;
  font-weight: bold;
  margin-bottom: 1.5em;
  margin-top: 0.5em;
  color: #111;
  border-bottom: 2px solid #333;
  padding-bottom: 0.3em;
}

h2 { font-size: 1.3em; color: #222; margin-top: 1.5em; }
h3 { font-size: 1.1em; color: #333; margin-top: 1.2em; }
p { margin: 0.8em 0; text-indent: 1.5em; }
p:first-of-type { text-indent: 0; }

ul, ol { margin: 0.8em 0 0.8em 2em; }
li { margin: 0.4em 0; }
blockquote {
  border-left: 3px solid #888;
  margin: 1em 0;
  padding: 0.5em 1em;
  color: #444;
  font-style: italic;
}
strong { font-weight: bold; }
em { font-style: italic; }
code { font-family: monospace; font-size: 0.9em; background: #f4f4f4; padding: 0.1em 0.3em; }
pre { background: #f4f4f4; padding: 1em; overflow-x: auto; }

/* Índice */
nav ol { list-style: none; padding: 0; }
nav li { margin: 0.5em 0; }
nav a { text-decoration: none; color: #333; }`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Utilitários
// ─────────────────────────────────────────────────────────────────────────────

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function markdownToHtml(markdown: string): string {
  // marked é síncrono com a configuração padrão
  const result = marked(markdown, { async: false });
  if (typeof result === 'string') return result;
  // fallback básico se marked não estiver disponível
  return markdown
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h2>$1</h2>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[h|u|l])(.+)$/gm, '<p>$1</p>');
}
