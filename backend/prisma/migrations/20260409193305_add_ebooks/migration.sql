-- CreateTable
CREATE TABLE "ebooks" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "author" TEXT NOT NULL DEFAULT 'Anônimo',
    "description" TEXT,
    "keywords" TEXT NOT NULL DEFAULT '[]',
    "category1" TEXT,
    "category2" TEXT,
    "language" TEXT NOT NULL DEFAULT 'pt-BR',
    "status" TEXT NOT NULL DEFAULT 'rascunho',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "aiGenerated" BOOLEAN NOT NULL DEFAULT true,
    "aiDisclosure" TEXT,
    "wordCount" INTEGER NOT NULL DEFAULT 0,
    "epubPath" TEXT,
    "coverPath" TEXT,
    "priceUSD" REAL,
    "priceBRL" REAL,
    "asin" TEXT,
    "topic" TEXT,
    "targetAudience" TEXT,
    "chaptersCount" INTEGER NOT NULL DEFAULT 10,
    "wordsPerChapter" INTEGER NOT NULL DEFAULT 1500,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "chapters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ebookId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "order" INTEGER NOT NULL DEFAULT 0,
    "wordCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'pendente',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "chapters_ebookId_fkey" FOREIGN KEY ("ebookId") REFERENCES "ebooks" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "generation_logs" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ebookId" INTEGER NOT NULL,
    "step" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "message" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "generation_logs_ebookId_fkey" FOREIGN KEY ("ebookId") REFERENCES "ebooks" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
