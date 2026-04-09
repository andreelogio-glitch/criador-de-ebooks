import { create } from 'zustand';
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export interface TemplateTask {
  title: string;
  status?: string;
}

export interface Template {
  id: number;
  name: string;
  description?: string;
  icon: string;
  category: string;
  tasks: TemplateTask[];
  createdAt: string;
  updatedAt: string;
}

interface TemplateStore {
  templates: Template[];
  loading: boolean;
  error: string | null;
  
  fetchTemplates: () => Promise<void>;
  fetchTemplatesByCategory: (category: string) => Promise<void>;
  createTemplate: (data: Omit<Template, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTemplate: (id: number, data: Partial<Template>) => Promise<void>;
  deleteTemplate: (id: number) => Promise<void>;
}

export const useTemplateStore = create<TemplateStore>((set) => ({
  templates: [],
  loading: false,
  error: null,

  fetchTemplates: async () => {
    set({ loading: true, error: null });
    try {
      const response = await axios.get(`${API_BASE_URL}/templates`);
      set({ templates: response.data, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  fetchTemplatesByCategory: async (category) => {
    set({ loading: true, error: null });
    try {
      const response = await axios.get(`${API_BASE_URL}/templates?category=${category}`);
      set({ templates: response.data, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  createTemplate: async (data) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/templates`, data);
      set((state) => ({
        templates: [...state.templates, response.data],
      }));
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  updateTemplate: async (id, updates) => {
    try {
      const response = await axios.patch(`${API_BASE_URL}/templates/${id}`, updates);
      set((state) => ({
        templates: state.templates.map((t) => (t.id === id ? response.data : t)),
      }));
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  deleteTemplate: async (id) => {
    try {
      await axios.delete(`${API_BASE_URL}/templates/${id}`);
      set((state) => ({
        templates: state.templates.filter((t) => t.id !== id),
      }));
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },
}));
