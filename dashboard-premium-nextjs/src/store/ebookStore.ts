import { create } from 'zustand';
import api from '@/lib/api';

// ─────────────────────────────────────────────────────────────────────────────
// Tipos
// ─────────────────────────────────────────────────────────────────────────────

export interface Ebook {
  id: number;
  title: string;
  subtitle?: string;
  author: string;
  description?: string;
  keywords: string;    // JSON string
  category1?: string;
  category2?: string;
  language: string;
  status: 'rascunho' | 'gerando' | 'pronto' | 'publicado' | 'erro';
  progress: number;
  aiGenerated: boolean;
  wordCount: number;
  chaptersCount?: number;
  wordsPerChapter?: number;
  topic?: string;
  targetAudience?: string;
  epubPath?: string;
  priceUSD?: number;
  priceBRL?: number;
  asin?: string;
  createdAt: string;
  _count?: { chapters: number };
}

export interface CreateEbookPayload {
  title: string;
  subtitle?: string;
  author?: string;
  topic?: string;
  targetAudience?: string;
  language?: string;
  chaptersCount?: number;
  wordsPerChapter?: number;
  category1?: string;
  category2?: string;
  priceUSD?: number;
  priceBRL?: number;
}

interface EbookStore {
  ebooks: Ebook[];
  selectedEbook: Ebook | null;
  loading: boolean;
  generatingIds: number[];   // array em vez de Set — referência estável no Zustand
  error: string | null;

  fetchEbooks: () => Promise<void>;
  fetchEbook: (id: number) => Promise<Ebook | null>;
  createEbook: (data: CreateEbookPayload) => Promise<Ebook>;
  generateEbook: (id: number) => Promise<void>;
  updateEbookProgress: (id: number, progress: number, status: string) => void;
  markGenerated: (id: number) => void;
  setSelectedEbook: (ebook: Ebook | null) => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Store
// ─────────────────────────────────────────────────────────────────────────────

export const useEbookStore = create<EbookStore>((set, get) => ({
  ebooks: [],
  selectedEbook: null,
  loading: false,
  generatingIds: [],
  error: null,

  fetchEbooks: async () => {
    set({ loading: true, error: null });
    try {
      const res = await api.get('/ebooks');
      set({ ebooks: res.data, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  fetchEbook: async (id: number) => {
    try {
      const res = await api.get(`/ebooks/${id}`);
      return res.data as Ebook;
    } catch {
      return null;
    }
  },

  createEbook: async (data: CreateEbookPayload) => {
    const res = await api.post('/ebooks', data);
    const ebook = res.data as Ebook;
    set((s) => ({ ebooks: [ebook, ...s.ebooks] }));
    return ebook;
  },

  generateEbook: async (id: number) => {
    set((s) => ({ generatingIds: [...s.generatingIds, id] }));
    try {
      await api.post(`/ebooks/${id}/generate`);
      set((s) => ({
        ebooks: s.ebooks.map((e) =>
          e.id === id ? { ...e, status: 'gerando' as const, progress: 0 } : e
        ),
      }));
    } catch (e: any) {
      set((s) => ({
        generatingIds: s.generatingIds.filter((i) => i !== id),
        error: e.message,
      }));
    }
  },

  updateEbookProgress: (id: number, progress: number, status: string) => {
    set((s) => ({
      ebooks: s.ebooks.map((e) =>
        e.id === id ? { ...e, progress, status: status as Ebook['status'] } : e
      ),
    }));
  },

  markGenerated: (id: number) => {
    set((s) => ({
      generatingIds: s.generatingIds.filter((i) => i !== id),
      ebooks: s.ebooks.map((e) =>
        e.id === id ? { ...e, status: 'pronto' as const, progress: 100 } : e
      ),
    }));
    get().fetchEbooks();
  },

  setSelectedEbook: (ebook) => set({ selectedEbook: ebook }),
}));
