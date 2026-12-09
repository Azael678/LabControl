// Servicio de Equipos — /api/equipments
import api from './api';
import type { Equipment } from '../types/api';

export const equipmentService = {
  // GET /api/equipments
  list: async (params?: {
    laboratoryId?: number;
    category?: string;
    status?: string;
    search?: string;
  }): Promise<Equipment[]> => {
    const response = await api.get('/equipments', { params });
    return response.data;
  },

  // GET /api/equipments/:id
  getById: async (id: number): Promise<Equipment> => {
    const response = await api.get(`/equipments/${id}`);
    return response.data;
  },

  // POST /api/equipments (ACT-01)
  create: async (data: {
    codigoInstitucional: string;
    name: string;
    brand: string;
    model: string;
    category: string;
    description: string;
    status: 'Disponible' | 'EnMantenimiento' | 'DadoDeBaja';
    statusReason: string;
    laboratoryId: number;
  }): Promise<Equipment> => {
    const response = await api.post('/equipments', data);
    return response.data;
  },

  // PATCH /api/equipments/:id (ACT-01)
  update: async (id: number, data: Partial<{
    codigoInstitucional: string;
    name: string;
    brand: string;
    model: string;
    category: string;
    description: string;
    status: string;
    statusReason: string;
    laboratoryId: number;
  }>): Promise<Equipment> => {
    const response = await api.patch(`/equipments/${id}`, data);
    return response.data;
  },

  // PATCH /api/equipments/:id/status (ACT-01)
  changeStatus: async (id: number, data: {
    status: 'Disponible' | 'EnMantenimiento' | 'DadoDeBaja';
    statusReason: string;
  }): Promise<Equipment> => {
    const response = await api.patch(`/equipments/${id}/status`, data);
    return response.data;
  },
};