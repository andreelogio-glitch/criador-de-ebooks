'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useEbookStore, Ebook } from '@/store/ebookStore';
import { getSocket } from '@/hooks/useSocket';
import ProtectedRoute from '@/components/ProtectedRoute';
import EbookCreator from '@/components/EbookCreator';

// ─────────────────────────────────────────────────────────────────────────────
// Status helpers
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  rascunho:  { label: 'Rascunho',  color: 'bg-slate-500/20 text-slate-300 border-slate-500/30' },
  gerando:   { label: 'Gerando...', color: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' },
  pronto:    { label: 'Pronto',    color: 'bg-green-500/20 text-green-300 border-green-500/30' },
  publicado: { label: 'Publicado', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
  erro:      { label: 'Erro',      color: 'bg-red-500/20 text-red-300 border-red-500/30' },
};

// ─────────────────────────────────────────────────────────────────────────────
// EbookCard
// ─────────────────────────────────────────────────────────────────────────────

function EbookCard({ ebook, onGenerate, generating }: {
  ebook: Ebook;
  onGenerate: (id: number) => void;
  generating: boolean;
}) {
  const cfg = STATUS_CONFIG[ebook.status] || STATUS_CONFIG.rascunho;
  const keywords = JSON.parse(ebook.keywords || '[]') as string[];

  const downloadEpub = () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    window.open(`${apiUrl}/ebooks/${ebook.id}/export`, '_blank');
  };

  const viewChecklist = () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    window.open(`${apiUrl}/ebooks/${ebook.id}/kdp-checklist`, '_blank');
  };

  return (
    <div className="card-premium flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-50 leading-tight truncate">{ebook.title}</h3>
          {ebook.subtitle && (
            <p className="text-sm text-slate-400 mt-0.5 truncate">{ebook.subtitle}</p>
          )}
          <p className="text-xs text-slate-500 mt-1">{ebook.author}</p>
        </div>
        <span className={`badge-status flex-shrink-0 border ${cfg.color}`}>{cfg.label}</span>
      </div>

      {/* Progress bar */}
      {ebook.status === 'gerando' && (
        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Gerando com IA...</span>
            <span>{ebook.progress}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 transition-all duration-500"
              style={{ width: `${ebook.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Metadados */}
      <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
        <span>
          {ebook._count?.chapters ?? 0} capítulos
        </span>
        <span>{ebook.wordCount > 0 ? `${ebook.wordCount.toLocaleString()} palavras` : `~${((ebook.chaptersCount || 10) * (ebook.wordsPerChapter || 1500)).toLocaleString()} palavras`}</span>
        {ebook.category1 && <span className="col-span-2 truncate">{ebook.category1}</span>}
        {ebook.priceUSD && <span>USD ${ebook.priceUSD}</span>}
        {ebook.language && <span>{ebook.language}</span>}
      </div>

      {/* Keywords */}
      {keywords.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {keywords.slice(0, 4).map((kw, i) => (
            <span key={i} className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs">
              {kw}
            </span>
          ))}
          {keywords.length > 4 && (
            <span className="px-2 py-0.5 text-slate-500 text-xs">+{keywords.length - 4}</span>
          )}
        </div>
      )}

      {/* Ações */}
      <div className="flex gap-2 flex-wrap">
        {(ebook.status === 'rascunho' || ebook.status === 'erro') && (
          <button
            onClick={() => onGenerate(ebook.id)}
            disabled={generating}
            className="btn-primary text-xs px-3 py-1.5 flex-1 disabled:opacity-50"
          >
            {generating ? 'Iniciando...' : 'Gerar com IA'}
          </button>
        )}

        {ebook.status === 'pronto' && (
          <>
            <button
              onClick={downloadEpub}
              className="btn-primary text-xs px-3 py-1.5 flex-1"
            >
              Baixar EPUB
            </button>
            <button
              onClick={viewChecklist}
              className="btn-secondary text-xs px-3 py-1.5"
            >
              KDP Check
            </button>
          </>
        )}

        {ebook.status === 'gerando' && (
          <div className="text-xs text-yellow-400 text-center w-full py-1 animate-pulse">
            Aguarde... progresso em tempo real
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Página principal
// ─────────────────────────────────────────────────────────────────────────────

function EbooksContent() {
  const { ebooks, loading, generatingIds, fetchEbooks, generateEbook, updateEbookProgress, markGenerated } = useEbookStore();
  const [showCreator, setShowCreator] = useState(false);
  const [toast, setToast] = useState('');

  // Carregar ebooks apenas uma vez na montagem
  useEffect(() => {
    fetchEbooks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escutar eventos WebSocket — usa singleton getSocket() sem causar re-renders
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onProgress = (data: any) => updateEbookProgress(data.ebookId, data.progress, 'gerando');
    const onGenerated = (data: any) => {
      markGenerated(data.ebookId);
      showToast(`Ebook gerado! ${data.wordCount?.toLocaleString()} palavras.`);
    };
    const onError = (data: any) => {
      updateEbookProgress(data.ebookId, 0, 'erro');
      showToast(`Erro: ${data.message}`);
    };
    const onCreated = () => fetchEbooks();

    socket.on('ebook:progress', onProgress);
    socket.on('ebook:generated', onGenerated);
    socket.on('ebook:error', onError);
    socket.on('ebook:created', onCreated);

    return () => {
      socket.off('ebook:progress', onProgress);
      socket.off('ebook:generated', onGenerated);
      socket.off('ebook:error', onError);
      socket.off('ebook:created', onCreated);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 5000);
  }

  const stats = {
    total: ebooks.length,
    prontos: ebooks.filter((e) => e.status === 'pronto').length,
    gerando: ebooks.filter((e) => e.status === 'gerando').length,
    totalWords: ebooks.reduce((sum, e) => sum + e.wordCount, 0),
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="glass-effect sticky top-0 z-50 border-b border-slate-700 px-8 py-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Link href="/" className="text-slate-400 hover:text-slate-200 text-sm">Dashboard</Link>
              <span className="text-slate-600">/</span>
              <h1 className="section-title">Ebooks</h1>
            </div>
            <p className="mt-1 text-sm text-slate-400">Gerador automático de ebooks para Amazon KDP</p>
          </div>
          <button
            onClick={() => setShowCreator(true)}
            className="btn-primary"
          >
            + Novo Ebook
          </button>
        </div>
      </header>

      <main className="p-8 space-y-8">
        {/* Stats */}
        <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: 'Total de Ebooks', value: stats.total },
            { label: 'Prontos', value: stats.prontos },
            { label: 'Gerando agora', value: stats.gerando },
            { label: 'Total de Palavras', value: stats.totalWords > 0 ? stats.totalWords.toLocaleString() : '—' },
          ].map((s, i) => (
            <div key={i} className="card-premium">
              <div className="text-sm text-slate-400 mb-1">{s.label}</div>
              <div className="text-3xl font-bold text-purple-400">{s.value}</div>
            </div>
          ))}
        </section>

        {/* Lista de Ebooks */}
        <section>
          <h2 className="mb-6 text-2xl font-bold text-slate-50">Seus Ebooks</h2>

          {loading ? (
            <div className="text-center text-slate-400 py-12">Carregando ebooks...</div>
          ) : ebooks.length === 0 ? (
            <div className="card-premium text-center py-16">
              <div className="text-5xl mb-4">📚</div>
              <p className="text-slate-300 text-lg font-semibold mb-2">Nenhum ebook ainda</p>
              <p className="text-slate-500 text-sm mb-6">
                Crie seu primeiro ebook e deixe o Claude gerar o conteúdo automaticamente
              </p>
              <button onClick={() => setShowCreator(true)} className="btn-primary">
                Criar Primeiro Ebook
              </button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {ebooks.map((ebook) => (
                <EbookCard
                  key={ebook.id}
                  ebook={ebook}
                  onGenerate={generateEbook}
                  generating={generatingIds.includes(ebook.id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Info sobre API Key */}
        <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-6">
          <h3 className="text-amber-400 font-semibold mb-2">Como configurar a IA</h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            Para gerar conteúdo real com o Claude, adicione sua chave no arquivo{' '}
            <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300 text-xs">backend/.env</code>:
          </p>
          <pre className="mt-3 rounded-lg bg-slate-900 p-4 text-xs text-green-400 font-mono overflow-x-auto">
            ANTHROPIC_API_KEY=sk-ant-...
          </pre>
          <p className="text-slate-500 text-xs mt-2">
            Sem a chave, o sistema gera conteúdo placeholder para testes. Obtenha em{' '}
            <span className="text-blue-400">console.anthropic.com</span>
          </p>
        </section>
      </main>

      {/* Modal Criar Ebook */}
      {showCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-slate-700">
              <h2 className="text-xl font-bold text-slate-50">Criar Novo Ebook</h2>
              <button
                onClick={() => setShowCreator(false)}
                className="text-slate-400 hover:text-slate-200 text-2xl leading-none"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <EbookCreator
                onCreated={() => {
                  setShowCreator(false);
                  fetchEbooks();
                  showToast('Ebook criado! Aguarde a geração via WebSocket.');
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-slate-800 border border-slate-600 px-5 py-3 text-sm text-slate-200 shadow-2xl max-w-sm">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function EbooksPage() {
  return (
    <ProtectedRoute>
      <EbooksContent />
    </ProtectedRoute>
  );
}
