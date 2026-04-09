'use client';

import { useState } from 'react';
import { downloadSquadPDF } from '@/lib/pdf';

interface SquadPDFExportProps {
  squadId: number;
  squadName: string;
  className?: string;
}

export default function SquadPDFExport({ squadId, squadName, className = '' }: SquadPDFExportProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleExport = async () => {
    setLoading(true);
    setError('');

    try {
      await downloadSquadPDF(squadId, squadName);
    } catch (err: any) {
      setError('Erro ao gerar PDF. Tente novamente.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={className}>
      <button
        onClick={handleExport}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 hover:shadow-lg hover:shadow-purple-500/50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-semibold text-white transition-all"
      >
        <span>📄</span>
        {loading ? 'Gerando PDF...' : 'Exportar PDF'}
      </button>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
    </div>
  );
}
