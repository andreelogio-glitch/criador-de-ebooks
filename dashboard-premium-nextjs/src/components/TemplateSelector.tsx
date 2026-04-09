'use client';

import { useState, useEffect } from 'react';
import { useTemplateStore, Template } from '@/store/templateStore';
import { useSquadStore } from '@/store/squadStore';
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function TemplateSelector() {
  const { templates, fetchTemplates } = useTemplateStore();
  const { fetchSquads } = useSquadStore();
  const [showModal, setShowModal] = useState(false);
  const [squadName, setSquadName] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const handleCreateSquad = async () => {
    if (!squadName || !selectedTemplate) {
      setError('Por favor, preencha o nome do squad e selecione um template');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.post(
        `${API_BASE_URL}/squads/from-template/${selectedTemplate.id}`,
        { name: squadName }
      );

      // Reset form
      setSquadName('');
      setSelectedTemplate(null);
      setShowModal(false);

      // Refresh squads list
      fetchSquads();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao criar squad');
    } finally {
      setLoading(false);
    }
  };

  if (!showModal) {
    return (
      <button
        onClick={() => setShowModal(true)}
        className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:shadow-lg hover:shadow-blue-500/50 rounded-lg font-semibold text-white transition-all"
      >
        ➕ Novo Squad com Template
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 rounded-2xl max-w-2xl w-full p-8 border border-purple-500/30">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-50">Criar Squad com Template</h2>
          <button
            onClick={() => setShowModal(false)}
            className="text-slate-400 hover:text-slate-200 text-2xl"
          >
            ✕
          </button>
        </div>

        {/* Squad Name Input */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Nome do Squad
          </label>
          <input
            type="text"
            value={squadName}
            onChange={(e) => setSquadName(e.target.value)}
            placeholder="Ex: Novo Projeto"
            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none transition-colors"
          />
        </div>

        {/* Templates Grid */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-slate-300 mb-4">Selecione um Template</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-64 overflow-y-auto">
            {templates.map((template) => (
              <div
                key={template.id}
                onClick={() => setSelectedTemplate(template)}
                className={`p-4 rounded-lg cursor-pointer transition-all border-2 ${
                  selectedTemplate?.id === template.id
                    ? 'border-purple-500 bg-purple-500/10'
                    : 'border-slate-700 bg-slate-800 hover:border-purple-500/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{template.icon}</span>
                  <div className="flex-1">
                    <h4 className="font-semibold text-slate-50">{template.name}</h4>
                    <p className="text-sm text-slate-400">{template.description}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs bg-slate-700 text-slate-300 px-2 py-1 rounded">
                        {template.category}
                      </span>
                      <span className="text-xs text-slate-500">
                        {template.tasks.length} tarefas
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Template Preview */}
        {selectedTemplate && (
          <div className="mb-6 p-4 bg-slate-800 rounded-lg border border-slate-700">
            <h4 className="font-semibold text-slate-50 mb-3">Tarefas que serão criadas:</h4>
            <ul className="space-y-2">
              {selectedTemplate.tasks.map((task, idx) => (
                <li key={idx} className="flex items-center gap-2 text-sm text-slate-400">
                  <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                  {task.title}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mb-6 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={() => setShowModal(false)}
            className="flex-1 px-4 py-2 bg-slate-800 text-slate-300 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleCreateSquad}
            disabled={loading || !squadName || !selectedTemplate}
            className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg hover:shadow-lg hover:shadow-purple-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold"
          >
            {loading ? 'Criando...' : 'Criar Squad'}
          </button>
        </div>
      </div>
    </div>
  );
}
