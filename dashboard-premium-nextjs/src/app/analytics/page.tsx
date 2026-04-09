'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSquadStore } from '@/store/squadStore';
import { useTaskStore } from '@/store/taskStore';
import { useAuthStore } from '@/store/authStore';
import { useSocket } from '@/hooks/useSocket';
import ProtectedRoute from '@/components/ProtectedRoute';
import AnalyticsDashboard from '@/components/AnalyticsDashboard';

function AnalyticsContent() {
  const router = useRouter();
  const { fetchSquads } = useSquadStore();
  const { fetchTasks } = useTaskStore();
  const { user, logout } = useAuthStore();
  useSocket();

  useEffect(() => {
    fetchSquads();
    fetchTasks();
  }, [fetchSquads, fetchTasks]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="glass-effect sticky top-0 z-50 border-b border-slate-700 px-8 py-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="section-title">📊 Analytics Dashboard</h1>
            <p className="mt-1 text-sm text-slate-400">
              Métricas e Análises • {user?.email ? `Logado como ${user.email}` : 'API Conectada ✅'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/')}
              className="px-4 py-2 bg-purple-600/20 text-purple-400 border border-purple-500/30 rounded-lg hover:bg-purple-600/30 transition-colors"
            >
              ← Voltar ao Dashboard
            </button>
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
        <AnalyticsDashboard />
      </main>
    </div>
  );
}

export default function Analytics() {
  return (
    <ProtectedRoute>
      <AnalyticsContent />
    </ProtectedRoute>
  );
}
