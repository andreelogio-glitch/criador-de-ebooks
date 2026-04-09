'use client';

import { create } from 'zustand';
import api from '@/lib/api';

export interface UserInfo {
  id: number;
  email: string;
  name: string;
  role: 'admin' | 'editor' | 'member';
  createdAt: string;
  updatedAt: string;
}

interface UserStore {
  users: UserInfo[];
  currentUser: UserInfo | null;
  loading: boolean;
  error: string | null;
  fetchUsers: () => Promise<void>;
  fetchCurrentUser: () => Promise<void>;
  updateUserRole: (userId: number, role: string) => Promise<void>;
  deleteUser: (userId: number) => Promise<void>;
}

export const useUserStore = create<UserStore>((set) => ({
  users: [],
  currentUser: null,
  loading: false,
  error: null,

  fetchUsers: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get('/users');
      set({ users: response.data, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  fetchCurrentUser: async () => {
    try {
      const response = await api.get('/users/me');
      set({ currentUser: response.data });
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  updateUserRole: async (userId: number, role: string) => {
    try {
      const response = await api.patch(`/users/${userId}/role`, { role });
      set((state) => ({
        users: state.users.map((u) => (u.id === userId ? response.data : u)),
      }));
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  deleteUser: async (userId: number) => {
    try {
      await api.delete(`/users/${userId}`);
      set((state) => ({
        users: state.users.filter((u) => u.id !== userId),
      }));
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },
}));
