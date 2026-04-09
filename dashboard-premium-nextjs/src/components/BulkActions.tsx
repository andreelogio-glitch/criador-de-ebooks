'use client';

interface BulkActionsProps {
  selectedCount: number;
  totalCount: number;
  onSelectAll: () => void;
  onStatusChange: (status: string) => void;
  onDelete: () => void;
  loading: boolean;
}

export default function BulkActions({
  selectedCount,
  totalCount,
  onSelectAll,
  onStatusChange,
  onDelete,
  loading,
}: BulkActionsProps) {
  return (
    <div className="card-premium border-l-4 border-purple-500 bg-purple-500/5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onSelectAll}
            className="text-sm text-slate-300 hover:text-slate-100 transition-colors"
          >
            {selectedCount === totalCount ? '✓ Desselecionar todos' : '✓ Selecionar todos'}
          </button>
          <div className="text-sm font-medium text-slate-100">
            {selectedCount} de {totalCount} selecionadas
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onStatusChange('em progresso')}
            disabled={loading}
            className="px-3 py-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 text-sm font-medium transition-colors disabled:opacity-50"
          >
            ⚡ Em Progresso
          </button>

          <button
            onClick={() => onStatusChange('aguardando')}
            disabled={loading}
            className="px-3 py-2 rounded-lg bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 text-sm font-medium transition-colors disabled:opacity-50"
          >
            ⏸️ Aguardando
          </button>

          <button
            onClick={() => onStatusChange('concluído')}
            disabled={loading}
            className="px-3 py-2 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 text-sm font-medium transition-colors disabled:opacity-50"
          >
            ✅ Concluído
          </button>

          <button
            onClick={onDelete}
            disabled={loading}
            className="px-3 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 text-sm font-medium transition-colors disabled:opacity-50"
          >
            🗑️ Deletar
          </button>
        </div>
      </div>
    </div>
  );
}
