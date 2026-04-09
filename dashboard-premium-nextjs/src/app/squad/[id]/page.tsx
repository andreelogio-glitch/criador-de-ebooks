'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSquadStore } from '@/store/squadStore';
import { useTaskStore } from '@/store/taskStore';
import { useAuthStore } from '@/store/authStore';
import { useSocket } from '@/hooks/useSocket';
import ProtectedRoute from '@/components/ProtectedRoute';
import TaskBoard from '@/components/TaskBoard';
import Link from 'next/link';

function SquadDetailContent() {
  const router = useRouter();
  const params = useParams();
  const squadId = parseInt(params.id as string);
  
  const { squads, fetchSquads } = useSquadStore();
  const { fetchTasks } = useTaskStore();
  const { user, logout } = useAuthStore();
  useSocket();

  const squad = squads.find(s => s.id === squadId);

  useEffect(() => {
    fetchSquads();
    fetchTasks();
  }, [fetchSquads, fetchTasks]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  if (!squad) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="card-premium text-center">
          <p className="text-slate-400 mb-4">Squad não encontrado</p>
          <Link href="/">
            <button className="btn-primary">Voltar ao Dashboard</button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="glass-effect sticky top-0 z-50 border-b border-slate-700 px-8 py-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="section-title">{squad.name}</h1>
            <p className="mt-1 text-sm text-slate-400">
              Gerenciamento de Tarefas • {user?.email ? `Logado como ${user.email}` : 'API Conectada ✅'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/">
              <button className="px-4 py-2 bg-slate-700/50 text-slate-300 border border-slate-600 rounded-lg hover:bg-slate-700 transition-colors">
                ← Voltar
              </button>
            </Link>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600/20 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-600/30 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="space-y-8 p-8">
        {/* Squad Info Card */}
        <section className="card-premium">
          <div className="mb-6 flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-50">Tarefas do Squad</h2>
              <p className="mt-2 text-slate-400">Arraste para reordenar, clique no checkbox para operações em lote</p>
            </div>
            <div className="text-right">
              <div className="text-sm text-slate-400">Status</div>
              <div className={`badge-status ${
                squad.status === 'ativo' ? 'badge-active' : 
                squad.status === 'pendente' ? 'badge-pending' : 
                'badge-inactive'
              }`}>
                {squad.status}
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm text-slate-400">Progresso do Squad</span>
              <span className="text-sm font-semibold text-purple-400">{squad.progress}%</span>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-500 to-purple-600 transition-all duration-300"
                style={{ width: `${squad.progress}%` }}
              />
            </div>
          </div>
        </section>

        {/* Task Board */}
        <section>
          <TaskBoard squadId={squadId} />
        </section>
      </main>
    </div>
  );
}

export default function SquadDetail() {
  return (
    <ProtectedRoute>
      <SquadDetailContent />
    </ProtectedRoute>
  );
}
