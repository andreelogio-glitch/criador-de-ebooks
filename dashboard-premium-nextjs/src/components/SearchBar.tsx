'use client';

import { useFilterStore } from '@/store/filterStore';
import { useSquadStore } from '@/store/squadStore';
import { useState } from 'react';

export default function SearchBar() {
  const { search, status, setSearch, setStatus, resetFilters } = useFilterStore();
  const { fetchSquads } = useSquadStore();
  const [isOpen, setIsOpen] = useState(false);

  const handleSearch = (value: string) => {
    setSearch(value);
    fetchSquads();
  };

  const handleStatusFilter = (newStatus: string | null) => {
    setStatus(newStatus);
    fetchSquads();
  };

  const handleReset = () => {
    resetFilters();
    fetchSquads();
  };

  const statusOptions = [
    { label: 'Pendente', value: 'pendente', color: 'bg-amber-500' },
    { label: 'Em Progresso', value: 'em-progresso', color: 'bg-blue-500' },
    { label: 'Concluído', value: 'concluido', color: 'bg-green-500' },
  ];

  const hasFilters = search || status;

  return (
    <div className="w-full space-y-3 mb-8">
      {/* Search Input */}
      <div className="relative">
        <div className="absolute left-3 top-3 text-gray-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="text"
          placeholder="🔍 Buscar squads por nome..."
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-200 bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition"
        />
      </div>

      {/* Status Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm font-medium text-gray-600">Status:</span>
        {statusOptions.map((option) => (
          <button
            key={option.value}
            onClick={() => handleStatusFilter(status === option.value ? null : option.value)}
            className={`px-3 py-1 rounded-full text-sm font-medium transition ${
              status === option.value
                ? `${option.color} text-white shadow-lg`
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {option.label}
          </button>
        ))}

        {hasFilters && (
          <button
            onClick={handleReset}
            className="ml-2 px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-700 hover:bg-red-200 transition"
          >
            ✕ Limpar
          </button>
        )}
      </div>

      {/* Active Filters Display */}
      {hasFilters && (
        <div className="flex gap-2 text-xs text-gray-600 bg-gray-50 p-2 rounded-lg">
          <span>Filtros ativos:</span>
          {search && <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded">Busca: "{search}"</span>}
          {status && <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">Status: {status}</span>}
        </div>
      )}
    </div>
  );
}
