import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export interface User {
  id: number;
  email: string;
  name: string;
  role?: string;
}

interface AuthStore {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  register: (email: string, password: string, name: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setToken: (token: string) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      loading: false,
      error: null,

      register: async (email, password, name) => {
        set({ loading: true, error: null });
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/register`, {
            email,
            password,
            name,
          });

          const { user, token } = response.data;

          // Set token em localStorage e no axios header
          localStorage.setItem('auth_token', token);
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

          set({
            user,
            token,
            loading: false,
          });
        } catch (error: any) {
          const errorMsg = error.response?.data?.error || 'Erro ao registrar';
          set({ error: errorMsg, loading: false });
          throw error;
        }
      },

      login: async (email, password) => {
        set({ loading: true, error: null });
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/login`, {
            email,
            password,
          });

          const { user, token } = response.data;

          // Set token em localStorage e no axios header
          localStorage.setItem('auth_token', token);
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

          set({
            user: {
              id: user.id,
              email: user.email,
              name: user.name,
            },
            token,
            loading: false,
          });
        } catch (error: any) {
          const errorMsg = error.response?.data?.error || 'Erro ao fazer login';
          set({ error: errorMsg, loading: false });
          throw error;
        }
      },

      logout: () => {
        localStorage.removeItem('auth_token');
        delete axios.defaults.headers.common['Authorization'];
        set({ user: null, token: null, error: null });
      },

      setToken: (token: string) => {
        localStorage.setItem('auth_token', token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        set({ token });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          axios.defaults.headers.common['Authorization'] = `Bearer ${state.token}`;
        }
      },
    }
  )
);
