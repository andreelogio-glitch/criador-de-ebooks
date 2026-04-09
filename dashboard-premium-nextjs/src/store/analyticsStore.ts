'use client';

import { create } from 'zustand';
import { Squad } from './squadStore';
import { Task } from './taskStore';

export interface AnalyticsMetrics {
  totalSquads: number;
  activeSquads: number;
  completedSquads: number;
  pendingSquads: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  averageProgress: number;
  completionRate: number;
  squadsByStatus: Record<string, number>;
  tasksByStatus: Record<string, number>;
}

interface AnalyticsStore {
  metrics: AnalyticsMetrics;
  calculateMetrics: (squads: Squad[], tasks: Task[]) => void;
}

export const useAnalyticsStore = create<AnalyticsStore>((set) => ({
  metrics: {
    totalSquads: 0,
    activeSquads: 0,
    completedSquads: 0,
    pendingSquads: 0,
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    pendingTasks: 0,
    averageProgress: 0,
    completionRate: 0,
    squadsByStatus: {},
    tasksByStatus: {},
  },

  calculateMetrics: (squads: Squad[], tasks: Task[]) => {
    const totalSquads = squads.length;
    const activeSquads = squads.filter(s => s.status === 'ativo').length;
    const completedSquads = squads.filter(s => s.status === 'concluido').length;
    const pendingSquads = squads.filter(s => s.status === 'pendente').length;

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'concluído').length;
    const inProgressTasks = tasks.filter(t => t.status === 'em progresso').length;
    const pendingTasks = tasks.filter(t => t.status === 'aguardando').length;

    const averageProgress =
      totalSquads > 0
        ? Math.round(
            squads.reduce((sum, squad) => sum + squad.progress, 0) / totalSquads
          )
        : 0;

    const completionRate =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const squadsByStatus = {
      ativo: activeSquads,
      concluido: completedSquads,
      pendente: pendingSquads,
    };

    const tasksByStatus = {
      'concluído': completedTasks,
      'em progresso': inProgressTasks,
      'aguardando': pendingTasks,
    };

    set({
      metrics: {
        totalSquads,
        activeSquads,
        completedSquads,
        pendingSquads,
        totalTasks,
        completedTasks,
        inProgressTasks,
        pendingTasks,
        averageProgress,
        completionRate,
        squadsByStatus,
        tasksByStatus,
      },
    });
  },
}));
