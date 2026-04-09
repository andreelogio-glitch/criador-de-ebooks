'use client';

import { useEffect } from 'react';
import { useSquadStore } from '@/store/squadStore';
import { useTaskStore } from '@/store/taskStore';
import { useAnalyticsStore } from '@/store/analyticsStore';
import { useSocket } from '@/hooks/useSocket';

export default function AnalyticsDashboard() {
  const { squads } = useSquadStore();
  const { tasks } = useTaskStore();
  const { metrics, calculateMetrics } = useAnalyticsStore();
  useSocket();

  useEffect(() => {
    calculateMetrics(squads, tasks);
  }, [squads, tasks, calculateMetrics]);

  const statCards = [
    { label: 'Total de Squads', value: metrics.totalSquads, icon: '📊', color: 'purple' },
    { label: 'Squads Ativos', value: metrics.activeSquads, icon: '🚀', color: 'blue' },
    { label: 'Squads Concluídos', value: metrics.completedSquads, icon: '✅', color: 'green' },
    { label: 'Progresso Médio', value: `${metrics.averageProgress}%`, icon: '📈', color: 'amber' },
    { label: 'Total de Tarefas', value: metrics.totalTasks, icon: '✓', color: 'cyan' },
    { label: 'Taxa de Conclusão', value: `${metrics.completionRate}%`, icon: '🎯', color: 'pink' },
  ];

  const colorMap: Record<string, string> = {
    purple: 'from-purple-500 to-purple-600',
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    amber: 'from-amber-500 to-amber-600',
    cyan: 'from-cyan-500 to-cyan-600',
    pink: 'from-pink-500 to-pink-600',
  };

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((stat, idx) => (
          <div
            key={idx}
            className={`card-premium relative overflow-hidden bg-gradient-to-br ${colorMap[stat.color]} bg-opacity-10`}
          >
            <div className="absolute -right-8 -top-8 text-6xl opacity-10">{stat.icon}</div>
            <div className="relative z-10">
              <div className="mb-2 text-sm text-slate-400">{stat.label}</div>
              <div className="text-3xl font-bold text-white">{stat.value}</div>
            </div>
          </div>
        ))}
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Status Distribution - Squads */}
        <section className="card-premium">
          <h3 className="mb-6 text-lg font-semibold text-slate-50">Distribuição de Squads</h3>
          <div className="space-y-4">
            {Object.entries(metrics.squadsByStatus).map(([status, count]) => {
              const total = metrics.totalSquads || 1;
              const percentage = Math.round((count / total) * 100);
              const colors: Record<string, string> = {
                ativo: 'bg-blue-500',
                pendente: 'bg-amber-500',
                concluido: 'bg-green-500',
              };
              const labels: Record<string, string> = {
                ativo: '🚀 Ativo',
                pendente: '⏳ Pendente',
                concluido: '✅ Concluído',
              };

              return (
                <div key={status}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-300">{labels[status]}</span>
                    <span className="text-sm font-semibold text-slate-100">
                      {count} ({percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-700">
                    <div
                      className={`h-full rounded-full ${colors[status]} transition-all duration-500`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Status Distribution - Tasks */}
        <section className="card-premium">
          <h3 className="mb-6 text-lg font-semibold text-slate-50">Distribuição de Tarefas</h3>
          <div className="space-y-4">
            {Object.entries(metrics.tasksByStatus).map(([status, count]) => {
              const total = metrics.totalTasks || 1;
              const percentage = Math.round((count / total) * 100);
              const colors: Record<string, string> = {
                'em progresso': 'bg-blue-500',
                'aguardando': 'bg-amber-500',
                'concluído': 'bg-green-500',
              };
              const icons: Record<string, string> = {
                'em progresso': '⚡',
                'aguardando': '⏸️',
                'concluído': '✅',
              };

              return (
                <div key={status}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-300">
                      {icons[status]} {status}
                    </span>
                    <span className="text-sm font-semibold text-slate-100">
                      {count} ({percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-700">
                    <div
                      className={`h-full rounded-full ${colors[status]} transition-all duration-500`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Detailed Stats */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tasks Overview */}
        <div className="card-premium">
          <h3 className="mb-6 text-lg font-semibold text-slate-50">Visão Geral de Tarefas</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-lg bg-green-500/10 p-4">
              <div className="mb-2 text-2xl">✅</div>
              <div className="text-2xl font-bold text-green-400">{metrics.completedTasks}</div>
              <div className="mt-1 text-xs text-slate-400">Concluídas</div>
            </div>
            <div className="rounded-lg bg-blue-500/10 p-4">
              <div className="mb-2 text-2xl">⚡</div>
              <div className="text-2xl font-bold text-blue-400">{metrics.inProgressTasks}</div>
              <div className="mt-1 text-xs text-slate-400">Em Progresso</div>
            </div>
            <div className="rounded-lg bg-amber-500/10 p-4">
              <div className="mb-2 text-2xl">⏸️</div>
              <div className="text-2xl font-bold text-amber-400">{metrics.pendingTasks}</div>
              <div className="mt-1 text-xs text-slate-400">Aguardando</div>
            </div>
          </div>
        </div>

        {/* Squads Overview */}
        <div className="card-premium">
          <h3 className="mb-6 text-lg font-semibold text-slate-50">Visão Geral de Squads</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-lg bg-blue-500/10 p-4">
              <div className="mb-2 text-2xl">🚀</div>
              <div className="text-2xl font-bold text-blue-400">{metrics.activeSquads}</div>
              <div className="mt-1 text-xs text-slate-400">Ativos</div>
            </div>
            <div className="rounded-lg bg-amber-500/10 p-4">
              <div className="mb-2 text-2xl">⏳</div>
              <div className="text-2xl font-bold text-amber-400">{metrics.pendingSquads}</div>
              <div className="mt-1 text-xs text-slate-400">Pendentes</div>
            </div>
            <div className="rounded-lg bg-green-500/10 p-4">
              <div className="mb-2 text-2xl">✅</div>
              <div className="text-2xl font-bold text-green-400">{metrics.completedSquads}</div>
              <div className="mt-1 text-xs text-slate-400">Concluídos</div>
            </div>
          </div>
        </div>
      </section>

      {/* Completion Rate Card */}
      <section className="card-premium">
        <h3 className="mb-6 text-lg font-semibold text-slate-50">Taxa de Conclusão Geral</h3>
        <div className="flex items-center justify-center">
          <div className="relative h-48 w-48">
            <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 200 200">
              <circle
                cx="100"
                cy="100"
                r="90"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-slate-700"
              />
              <circle
                cx="100"
                cy="100"
                r="90"
                fill="none"
                stroke="url(#gradient)"
                strokeWidth="2"
                strokeDasharray={`${(Math.PI * 90 * 2 * metrics.completionRate) / 100} ${
                  Math.PI * 90 * 2
                }`}
                className="transition-all duration-500"
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-4xl font-bold text-white">{metrics.completionRate}%</div>
              <div className="mt-2 text-sm text-slate-400">Concluído</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
