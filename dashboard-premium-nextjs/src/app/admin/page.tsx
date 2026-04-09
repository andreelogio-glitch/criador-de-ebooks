'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useUserStore, UserInfo } from '@/store/userStore';
import { useSocket } from '@/hooks/useSocket';
import ProtectedRoute from '@/components/ProtectedRoute';
import RoleGuard from '@/components/RoleGuard';
import Link from 'next/link';

function AdminPanelContent() {
  const router = useRouter();
  const { user: currentUser, logout } = useAuthStore();
  const { users, loading, fetchUsers, updateUserRole, deleteUser } = useUserStore();
  const [selectedRole, setSelectedRole] = useState<Record<number, string>>({});
  const [deleting, setDeleting] = useState<number | null>(null);
  useSocket();

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    const initial: Record<number, string> = {};
    users.forEach((user) => {
      initial[user.id] = user.role;
    });
    setSelectedRole(initial);
  }, [users]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const handleRoleChange = async (userId: number, newRole: string) => {
    try {
      await updateUserRole(userId, newRole);
      setSelectedRole((prev) => ({ ...prev, [userId]: newRole }));
    } catch (error: any) {
      alert(`Erro: ${error.message}`);
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (userId === currentUser?.id) {
      alert('Você não pode deletar sua própria conta');
      return;
    }

    if (!confirm('Tem certeza que deseja deletar este usuário?')) {
      return;
    }

    try {
      setDeleting(userId);
      await deleteUser(userId);
    } catch (error: any) {
      alert(`Erro: ${error.message}`);
    } finally {
      setDeleting(null);
    }
  };

  const roleColors: Record<string, string> = {
    admin: 'bg-red-500/20 text-red-300 border-red-500',
    editor: 'bg-blue-500/20 text-blue-300 border-blue-500',
    member: 'bg-slate-500/20 text-slate-300 border-slate-500',
  };

  const roleIcons: Record<string, string> = {
    admin: '👑',
    editor: '✏️',
    member: '👤',
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="glass-effect sticky top-0 z-50 border-b border-slate-700 px-8 py-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="section-title">👑 Admin Panel</h1>
            <p className="mt-1 text-sm text-slate-400">
              Gerenciar Usuários e Roles • {currentUser?.email}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/">
              <button className="px-4 py-2 bg-slate-700/50 text-slate-300 border border-slate-600 rounded-lg hover:bg-slate-700 transition-colors">
                ← Dashboard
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
        {/* Stats */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="card-premium">
            <div className="mb-2 text-sm text-slate-400">Total de Usuários</div>
            <div className="text-4xl font-bold text-purple-400">{users.length}</div>
          </div>
          <div className="card-premium">
            <div className="mb-2 text-sm text-slate-400">Administradores</div>
            <div className="text-4xl font-bold text-red-400">{users.filter(u => u.role === 'admin').length}</div>
          </div>
          <div className="card-premium">
            <div className="mb-2 text-sm text-slate-400">Editores & Membros</div>
            <div className="text-4xl font-bold text-blue-400">{users.filter(u => u.role !== 'admin').length}</div>
          </div>
        </section>

        {/* Users Table */}
        <section className="card-premium">
          <h2 className="mb-6 text-2xl font-bold text-slate-50">Lista de Usuários</h2>

          {loading ? (
            <div className="text-center text-slate-400">Carregando usuários...</div>
          ) : users.length === 0 ? (
            <div className="text-center text-slate-400">Nenhum usuário encontrado</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-slate-300">Nome</th>
                    <th className="px-4 py-3 font-semibold text-slate-300">Email</th>
                    <th className="px-4 py-3 font-semibold text-slate-300">Role</th>
                    <th className="px-4 py-3 font-semibold text-slate-300">Membro desde</th>
                    <th className="px-4 py-3 font-semibold text-slate-300">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-50">
                          {user.name}
                          {user.id === currentUser?.id && <span className="ml-2 text-xs text-purple-400">(você)</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{user.email}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{roleIcons[user.role]}</span>
                          <select
                            value={selectedRole[user.id] || user.role}
                            onChange={(e) => handleRoleChange(user.id, e.target.value)}
                            disabled={user.id === currentUser?.id}
                            className={`rounded-lg border px-3 py-1 text-sm font-medium transition-colors ${
                              roleColors[user.role]
                            } focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            <option value="admin">👑 Admin</option>
                            <option value="editor">✏️ Editor</option>
                            <option value="member">👤 Member</option>
                          </select>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-xs">
                        {new Date(user.createdAt).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleDeleteUser(user.id)}
                          disabled={user.id === currentUser?.id || deleting === user.id}
                          className="px-3 py-1 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {deleting === user.id ? '🗑️ Deletando...' : '🗑️ Deletar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Role Legend */}
        <section className="card-premium">
          <h2 className="mb-4 text-lg font-bold text-slate-50">Legenda de Roles</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg bg-red-500/10 p-4 border border-red-500/30">
              <div className="mb-2 text-lg">👑 Admin</div>
              <p className="text-sm text-slate-400">Acesso total ao sistema. Pode gerenciar usuários, criar squads, deletar recursos.</p>
            </div>
            <div className="rounded-lg bg-blue-500/10 p-4 border border-blue-500/30">
              <div className="mb-2 text-lg">✏️ Editor</div>
              <p className="text-sm text-slate-400">Pode criar e editar squads, gerenciar tarefas, usar templates.</p>
            </div>
            <div className="rounded-lg bg-slate-500/10 p-4 border border-slate-500/30">
              <div className="mb-2 text-lg">👤 Member</div>
              <p className="text-sm text-slate-400">Pode visualizar e atualizar tarefas, ver dashboards, usar templates.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function AdminPanel() {
  return (
    <ProtectedRoute>
      <RoleGuard allowedRoles={['admin']}>
        <AdminPanelContent />
      </RoleGuard>
    </ProtectedRoute>
  );
}
