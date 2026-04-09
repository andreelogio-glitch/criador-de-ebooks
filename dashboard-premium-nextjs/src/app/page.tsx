'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSquadStore } from '@/store/squadStore';
import { useTaskStore } from '@/store/taskStore';
import { useAuthStore } from '@/store/authStore';
import { useSocket } from '@/hooks/useSocket';
import ProtectedRoute from '@/components/ProtectedRoute';
import TemplateSelector from '@/components/TemplateSelector';
import SearchBar from '@/components/SearchBar';
import SquadPDFExport from '@/components/SquadPDFExport';
import SkillExecutionPanel from '@/components/SkillExecutionPanel';

function DashboardContent() {
  const router = useRouter();
  const { squads, loading: squadsLoading, fetchSquads } = useSquadStore();
  const { tasks, loading: tasksLoading, fetchTasks } = useTaskStore();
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

  const stats = [
    { label: 'Squads Ativos', value: squads.filter(s => s.status === 'ativo').length, trend: '+2 desde ontem' },
    { label: 'Tarefas Concluídas', value: tasks.filter(t => t.status === 'concluído').length, trend: '+8 esta semana' },
    { label: 'Eficiência', value: '94%', trend: 'Excelente desempenho' },
    { label: 'Tarefas em Progresso', value: tasks.filter(t => t.status === 'em progresso').length, trend: 'Esta semana' },
  ];

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="glass-effect sticky top-0 z-50 border-b border-slate-700 px-8 py-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="section-title">Criador de Ebooks</h1>
            <p className="mt-1 text-sm text-slate-400">
              Dashboard de Automação Premium • {user?.email ? `Logado como ${user.email}` : 'API Conectada ✅'}
              {user?.role && (
                <span className={`ml-2 inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                  user.role === 'admin' ? 'bg-red-500/20 text-red-300' :
                  user.role === 'editor' ? 'bg-blue-500/20 text-blue-300' :
                  'bg-slate-500/20 text-slate-300'
                }`}>
                  {user.role === 'admin' ? '👑' : user.role === 'editor' ? '✏️' : '👤'} {user.role}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button className="btn-secondary">Configurações</button>
            <Link href="/ebooks">
              <button className="px-4 py-2 bg-purple-600/20 text-purple-400 border border-purple-500/30 rounded-lg hover:bg-purple-600/30 transition-colors">
                📚 Ebooks
              </button>
            </Link>
            <Link href="/analytics">
              <button className="px-4 py-2 bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 rounded-lg hover:bg-indigo-600/30 transition-colors">
                📊 Analytics
              </button>
            </Link>
            {user?.role === 'admin' && (
              <Link href="/admin">
                <button className="px-4 py-2 bg-red-600/20 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-600/30 transition-colors">
                  👑 Admin
                </button>
              </Link>
            )}
            <TemplateSelector />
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
        {/* Stats Overview */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-4">
          {stats.map((stat, idx) => (
            <div key={idx} className="card-premium">
              <div className="mb-2 text-sm text-slate-400">{stat.label}</div>
              <div className="text-4xl font-bold text-purple-400">{stat.value}</div>
              <div className="mt-4 text-xs text-slate-500">{stat.trend}</div>
            </div>
          ))}
        </section>

        {/* Squads Grid */}
        <section>
          <h2 className="mb-6 text-2xl font-bold text-slate-50">Seus Squads</h2>
          <SearchBar />
          {squadsLoading ? (
            <div className="text-center text-slate-400">Carregando squads...</div>
          ) : squads.length === 0 ? (
            <div className="card-premium text-center text-slate-400">Nenhum squad encontrado. Crie um novo!</div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {squads.map((squad) => (
                <div key={squad.id} className="card-premium">
                  <Link href={`/squad/${squad.id}`} className="block">
                    <div className="mb-4 flex items-start justify-between">
                      <h3 className="font-semibold text-slate-50">{squad.name}</h3>
                      <span
                        className={`badge-status ${
                          squad.status === 'ativo'
                            ? 'badge-active'
                            : squad.status === 'pendente'
                              ? 'badge-pending'
                              : 'badge-inactive'
                        }`}
                      >
                        {squad.status}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-4">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs text-slate-400">Progresso</span>
                        <span className="text-sm font-semibold text-purple-400">{squad.progress}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-700">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-purple-500 to-purple-600 transition-all duration-300"
                          style={{ width: `${squad.progress}%` }}
                        />
                      </div>
                    </div>

                    <button className="btn-primary w-full">Detalhes</button>
                  </Link>

                  <div className="mt-3 border-t border-slate-700 pt-3">
                    <SquadPDFExport squadId={squad.id} squadName={squad.name} className="w-full" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Tasks In Progress */}
        <section>
          <h2 className="mb-6 text-2xl font-bold text-slate-50">Tarefas em Andamento</h2>
          {tasksLoading ? (
            <div className="text-center text-slate-400">Carregando tarefas...</div>
          ) : tasks.length === 0 ? (
            <div className="card-premium text-center text-slate-400">Nenhuma tarefa encontrada.</div>
          ) : (
            <div className="space-y-4">
              {tasks
                .filter(t => t.status !== 'concluído')
                .slice(0, 5)
                .map((task) => (
                  <div key={task.id} className="card-premium">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-50">{task.title}</h3>
                        <p className="mt-1 text-sm text-slate-400">ID Squad: {task.squadId}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span
                          className={`badge-status ${
                            task.status === 'em progresso' ? 'badge-active' : 'badge-pending'
                          }`}
                        >
                          {task.status}
                        </span>
                        <button className="btn-secondary">Ver Detalhes</button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>

        {/* Skills Execution */}
        <section>
          <SkillExecutionPanel />
        </section>
      </main>
    </div>
  );
}

export default function Dashboard() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
