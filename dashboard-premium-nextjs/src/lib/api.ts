import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Squads API
export const squadsAPI = {
  getAll: (filters?: { search?: string; status?: string | null }) => 
    api.get('/squads', { params: filters }),
  getById: (id: number) => api.get(`/squads/${id}`),
  create: (data: any) => api.post('/squads', data),
  update: (id: number, data: any) => api.patch(`/squads/${id}`, data),
};

// Tasks API
export const tasksAPI = {
  getAll: () => api.get('/tasks'),
  getBySquadId: (squadId: number) => api.get(`/tasks?squadId=${squadId}`),
  getById: (id: number) => api.get(`/tasks/${id}`),
  create: (data: any) => api.post('/tasks', data),
  update: (id: number, data: any) => api.patch(`/tasks/${id}`, data),
  reorder: (squadId: number, tasks: any[]) => api.post(`/tasks/reorder/${squadId}`, { tasks }),
  bulkUpdate: (taskIds: number[], data: any) => api.post('/tasks/bulk-update', { taskIds, ...data }),
  bulkDelete: (taskIds: number[]) => api.delete('/tasks/bulk-delete', { data: { taskIds } }),
};

// Skills API
export const skillsAPI = {
  getAll: () => api.get('/skills'),
  getById: (id: string) => api.get(`/skills/${id}`),
  execute: (id: string, input: any) => api.post(`/skills/${id}/execute`, { input }),
};

// Health API
export const healthAPI = {
  check: () => api.get('/health'),
};

export default api;
