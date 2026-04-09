'use client';

import { ReactNode } from 'react';
import { useAuthStore } from '@/store/authStore';
import Link from 'next/link';

interface RoleGuardProps {
  allowedRoles: string[];
  children: ReactNode;
  fallback?: ReactNode;
}

export default function RoleGuard({ allowedRoles, children, fallback }: RoleGuardProps) {
  const { user } = useAuthStore();

  if (!user) {
    return (
      fallback || (
        <div className="card-premium text-center text-slate-400">
          <p className="mb-4">Você precisa estar logado para acessar esta página</p>
          <Link href="/login">
            <button className="btn-primary">Fazer Login</button>
          </Link>
        </div>
      )
    );
  }

  if (!allowedRoles.includes(user.role || 'member')) {
    return (
      fallback || (
        <div className="card-premium text-center text-slate-400">
          <p className="mb-4">⛔ Acesso negado. Você não tem permissão para acessar esta página.</p>
          <p className="mb-4 text-sm">Seu role: {user.role || 'member'}</p>
          <Link href="/">
            <button className="btn-primary">Voltar ao Dashboard</button>
          </Link>
        </div>
      )
    );
  }

  return <>{children}</>;
}
