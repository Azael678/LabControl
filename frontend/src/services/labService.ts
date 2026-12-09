// Servicio de Laboratorios — /api/laboratories
import api from './api';
import type { Laboratory } from '../types/api';

export const labService = {
  // GET /api/laboratories
  list: async (): Promise<Laboratory[]> => {
    const response = await api.get('/laboratories');
    return response.data;
  },

  // POST /api/laboratories (ACT-01)
  create: async (data: { name: string; activo?: boolean }): Promise<Laboratory> => {
    const response = await api.post('/laboratories', data);
    return response.data;
  },

  // PATCH /api/laboratories/:id (ACT-01)
  update: async (id: number, data: Partial<{ name: string; activo: boolean }>): Promise<Laboratory> => {
    const response = await api.patch(`/laboratories/${id}`, data);
    return response.data;
  },

  // PATCH /api/laboratories/:id/toggle (ACT-01)
  toggleActive: async (id: number, activo: boolean): Promise<Laboratory> => {
    const response = await api.patch(`/laboratories/${id}/toggle`, { activo });
    return response.data;
  },
};