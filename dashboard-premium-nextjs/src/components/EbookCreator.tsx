'use client';

import { useState } from 'react';
import { useEbookStore, CreateEbookPayload } from '@/store/ebookStore';

const BISAC_CATEGORIES = [
  'Business & Money',
  'Self-Help',
  'Health, Fitness & Dieting',
  'Computers & Technology',
  'Education & Teaching',
  'Parenting & Relationships',
  'Cookbooks, Food & Wine',
  'Religion & Spirituality',
  'Politics & Social Sciences',
  'Biographies & Memoirs',
  'Science & Math',
  'Travel',
  'Humor & Entertainment',
  'Arts & Photography',
  'Law',
  'Medical Books',
];

const LANGUAGES = [
  { value: 'pt-BR', label: 'Português (Brasil)' },
  { value: 'en-US', label: 'English (US)' },
  { value: 'es', label: 'Español' },
];

export default function EbookCreator({ onCreated }: { onCreated?: () => void }) {
  const { createEbook, generateEbook } = useEbookStore();

  const [form, setForm] = useState<CreateEbookPayload>({
    title: '',
    topic: '',
    author: '',
    targetAudience: '',
    language: 'pt-BR',
    chaptersCount: 10,
    wordsPerChapter: 1500,
    category1: '',
    category2: '',
    priceUSD: 9.99,
  });

  const [autoGenerate, setAutoGenerate] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const set = (key: keyof CreateEbookPayload, val: any) =>
    setForm((f) => ({ ...f, [key]: val }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) { setError('Título é obrigatório'); return; }

    setSubmitting(true);
    setError('');
    try {
      const ebook = await createEbook({
        ...form,
        topic: form.topic || form.title,
      });

      if (autoGenerate) {
        await generateEbook(ebook.id);
      }

      onCreated?.();
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Erro ao criar ebook');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Linha 1: Título + Tópico */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            Título do Ebook <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="Ex: Guia Completo de Investimentos"
            className="input-field w-full"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            Tópico / Tema para IA
          </label>
          <input
            type="text"
            value={form.topic}
            onChange={(e) => set('topic', e.target.value)}
            placeholder="Ex: investimentos em renda fixa para iniciantes"
            className="input-field w-full"
          />
          <p className="mt-1 text-xs text-slate-500">Deixe vazio para usar o título</p>
        </div>
      </div>

      {/* Linha 2: Autor + Público-alvo */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Autor</label>
          <input
            type="text"
            value={form.author}
            onChange={(e) => set('author', e.target.value)}
            placeholder="Ex: João Silva"
            className="input-field w-full"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Público-alvo</label>
          <input
            type="text"
            value={form.targetAudience}
            onChange={(e) => set('targetAudience', e.target.value)}
            placeholder="Ex: adultos de 30-50 anos interessados em finanças"
            className="input-field w-full"
          />
        </div>
      </div>

      {/* Linha 3: Capítulos + Palavras/capítulo + Idioma */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            Número de Capítulos
          </label>
          <input
            type="number"
            min={3}
            max={30}
            value={form.chaptersCount}
            onChange={(e) => set('chaptersCount', parseInt(e.target.value))}
            className="input-field w-full"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            Palavras por Capítulo
          </label>
          <input
            type="number"
            min={500}
            max={5000}
            step={100}
            value={form.wordsPerChapter}
            onChange={(e) => set('wordsPerChapter', parseInt(e.target.value))}
            className="input-field w-full"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Idioma</label>
          <select
            value={form.language}
            onChange={(e) => set('language', e.target.value)}
            className="input-field w-full"
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>{l.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Linha 4: Categorias Amazon */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            Categoria BISAC Principal
          </label>
          <select
            value={form.category1}
            onChange={(e) => set('category1', e.target.value)}
            className="input-field w-full"
          >
            <option value="">Selecionar...</option>
            {BISAC_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            Categoria BISAC Secundária
          </label>
          <select
            value={form.category2}
            onChange={(e) => set('category2', e.target.value)}
            className="input-field w-full"
          >
            <option value="">Selecionar...</option>
            {BISAC_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Linha 5: Preço */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Preço (USD)</label>
          <input
            type="number"
            min={0.99}
            max={200}
            step={0.01}
            value={form.priceUSD}
            onChange={(e) => set('priceUSD', parseFloat(e.target.value))}
            className="input-field w-full"
          />
        </div>
        <div className="flex items-end">
          <div className="rounded-lg bg-slate-800/50 border border-slate-700 p-3 text-sm text-slate-400 w-full">
            <strong className="text-slate-300">Estimativa:</strong>{' '}
            ~{((form.chaptersCount || 10) * (form.wordsPerChapter || 1500)).toLocaleString()} palavras totais
          </div>
        </div>
      </div>

      {/* Auto-generate toggle */}
      <div className="flex items-center gap-3 rounded-lg bg-purple-500/10 border border-purple-500/30 p-4">
        <input
          type="checkbox"
          id="autoGenerate"
          checked={autoGenerate}
          onChange={(e) => setAutoGenerate(e.target.checked)}
          className="w-4 h-4 accent-purple-500"
        />
        <label htmlFor="autoGenerate" className="text-sm text-slate-300 cursor-pointer">
          <span className="font-semibold text-purple-400">Gerar conteúdo automaticamente</span> — o Claude irá gerar o ebook completo via IA após criar
        </label>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary px-8 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting
            ? 'Criando...'
            : autoGenerate
            ? 'Criar e Gerar Ebook'
            : 'Criar Rascunho'}
        </button>
      </div>
    </form>
  );
}
