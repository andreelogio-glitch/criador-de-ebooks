import { create } from 'zustand';
import { squadsAPI } from '@/lib/api';
import { useFilterStore } from './filterStore';

export interface Squad {
  id: number;
  name: string;
  status: 'ativo' | 'inativo' | 'pendente' | 'concluido';
  progress: number;
}

interface SquadStore {
  squads: Squad[];
  loading: boolean;
  error: string | null;
  fetchSquads: () => Promise<void>;
  addSquad: (squad: Omit<Squad, 'id'>) => Promise<void>;
  updateSquad: (id: number, squad: Partial<Squad>) => Promise<void>;
}

export const useSquadStore = create<SquadStore>((set) => ({
  squads: [],
  loading: false,
  error: null,

  fetchSquads: async () => {
    set({ loading: true, error: null });
    try {
      const { search, status } = useFilterStore.getState();
      const response = await squadsAPI.getAll({
        search: search || undefined,
        status: status || undefined,
      });
      set({ squads: response.data, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  addSquad: async (squadData) => {
    try {
      const response = await squadsAPI.create(squadData);
      set((state) => ({
        squads: [...state.squads, response.data],
      }));
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  updateSquad: async (id, updates) => {
    try {
      const response = await squadsAPI.update(id, updates);
      set((state) => ({
        squads: state.squads.map((s) => (s.id === id ? response.data : s)),
      }));
    } catch (error: any) {
      set({ error: error.message });
    }
  },
}));
