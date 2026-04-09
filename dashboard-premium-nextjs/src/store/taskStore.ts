import { create } from 'zustand';
import { tasksAPI } from '@/lib/api';

export interface Task {
  id: number;
  title: string;
  squadId: number;
  status: 'em progresso' | 'aguardando' | 'concluído';
  order?: number;
}

interface TaskStore {
  tasks: Task[];
  loading: boolean;
  error: string | null;
  fetchTasks: () => Promise<void>;
  fetchTasksBySquad: (squadId: number) => Promise<void>;
  addTask: (task: Omit<Task, 'id'>) => Promise<void>;
  updateTask: (id: number, task: Partial<Task>) => Promise<void>;
}

export const useTaskStore = create<TaskStore>((set) => ({
  tasks: [],
  loading: false,
  error: null,

  fetchTasks: async () => {
    set({ loading: true, error: null });
    try {
      const response = await tasksAPI.getAll();
      set({ tasks: response.data, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  fetchTasksBySquad: async (squadId) => {
    set({ loading: true, error: null });
    try {
      const response = await tasksAPI.getBySquadId(squadId);
      set({ tasks: response.data, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  addTask: async (taskData) => {
    try {
      const response = await tasksAPI.create(taskData);
      set((state) => ({
        tasks: [...state.tasks, response.data],
      }));
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  updateTask: async (id, updates) => {
    try {
      const response = await tasksAPI.update(id, updates);
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === id ? response.data : t)),
      }));
    } catch (error: any) {
      set({ error: error.message });
    }
  },
}));
