'use client';

import { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';

interface SkillResult {
  skillId: string;
  skillName: string;
  status: 'success' | 'error' | 'pending';
  output?: string;
  error?: string;
  executionTime: number;
  timestamp: string;
}

export default function SkillExecutionPanel() {
  const [skills, setSkills] = useState<any[]>([]);
  const [executing, setExecuting] = useState<string | null>(null);
  const [results, setResults] = useState<SkillResult[]>([]);
  const [selectedSkill, setSelectedSkill] = useState<string>('ui-ux-pro-max');
  const [inputData, setInputData] = useState<string>('{}');
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    // Fetch available skills
    fetch(`${baseUrl}/skills`)
      .then(res => res.json())
      .then(data => setSkills(data))
      .catch(err => console.error('Erro ao buscar skills:', err));

    // Connect to WebSocket for real-time updates
    const socketUrl = baseUrl.replace('/api', '');
    const socket = io(socketUrl);

    socket.on('skill:executing', (data) => {
      console.log('📢 Skill executando:', data);
      setExecuting(data.skillId);
    });

    socket.on('skill:executed', (result) => {
      console.log('✅ Skill ejecutada:', result);
      setExecuting(null);
      setResults(prev => [result, ...prev].slice(0, 10)); // Keep last 10
    });

    return () => {
      socket.disconnect();
    };
  }, [baseUrl]);

  const executeSkill = async () => {
    try {
      setExecuting(selectedSkill);
      const response = await fetch(`${baseUrl}/skills/${selectedSkill}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: JSON.parse(inputData) }),
      });

      const result = await response.json();
      if (response.ok) {
        setResults(prev => [result, ...prev]);
      } else {
        setResults(prev => [
          { ...result, skillId: selectedSkill, skillName: 'Unknown', status: 'error', executionTime: 0, timestamp: new Date().toISOString() },
          ...prev,
        ]);
      }
    } catch (err) {
      console.error('Erro ao executar skill:', err);
      setExecuting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card-premium p-6">
        <h2 className="text-2xl font-bold mb-4">⚡ Skill Execution Engine</h2>
        
        <div className="space-y-4">
          {/* Skill Selection */}
          <div>
            <label className="block text-sm font-medium mb-2">Selecione uma Skill:</label>
            <select
              value={selectedSkill}
              onChange={(e) => setSelectedSkill(e.target.value)}
              disabled={executing !== null}
              className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white disabled:opacity-50"
            >
              {skills.map(skill => (
                <option key={skill.id} value={skill.id}>
                  {skill.name} {skill.installed ? '✅' : '❌'}
                </option>
              ))}
            </select>
          </div>

          {/* Input Data */}
          <div>
            <label className="block text-sm font-medium mb-2">JSON Input:</label>
            <textarea
              value={inputData}
              onChange={(e) => setInputData(e.target.value)}
              disabled={executing !== null}
              className="w-full h-24 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white font-mono text-sm disabled:opacity-50"
              placeholder='{"component": "Button"}'
            />
          </div>

          {/* Execute Button */}
          <button
            onClick={executeSkill}
            disabled={executing !== null}
            className={`w-full py-3 rounded-lg font-semibold transition-all ${
              executing !== null
                ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                : 'btn-primary hover:scale-105'
            }`}
          >
            {executing === selectedSkill ? (
              <>⏳ Executando...</>
            ) : (
              <>🚀 Executar Skill</>
            )}
          </button>
        </div>
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-bold">📊 Últimas Execuções:</h3>
          {results.map((result, idx) => (
            <div
              key={idx}
              className={`card-premium p-4 border-l-4 ${
                result.status === 'success'
                  ? 'border-green-500'
                  : result.status === 'error'
                  ? 'border-red-500'
                  : 'border-yellow-500'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-semibold">{result.skillName}</p>
                  <p className="text-sm text-slate-400">
                    {new Date(result.timestamp).toLocaleTimeString('pt-BR')}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    result.status === 'success'
                      ? 'bg-green-900 text-green-200'
                      : 'bg-red-900 text-red-200'
                  }`}
                >
                  {result.status === 'success' ? '✅ Sucesso' : '❌ Erro'}
                </span>
              </div>

              {result.output && (
                <div className="bg-slate-800 p-3 rounded-lg mb-2 max-h-32 overflow-y-auto">
                  <p className="text-sm whitespace-pre-wrap font-mono text-slate-300">
                    {result.output}
                  </p>
                </div>
              )}

              {result.error && (
                <div className="bg-red-900 bg-opacity-30 p-3 rounded-lg mb-2">
                  <p className="text-sm text-red-300">{result.error}</p>
                </div>
              )}

              <p className="text-xs text-slate-500">
                ⏱️ Tempo de execução: {result.executionTime}ms
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
