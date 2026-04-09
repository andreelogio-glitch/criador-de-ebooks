import { create } from 'zustand';

export interface FilterState {
  search: string;
  status: string | null;
  setSearch: (search: string) => void;
  setStatus: (status: string | null) => void;
  resetFilters: () => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  search: '',
  status: null,
  
  setSearch: (search: string) => set({ search }),
  setStatus: (status: string | null) => set({ status }),
  
  resetFilters: () => set({ search: '', status: null }),
}));
