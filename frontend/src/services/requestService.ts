// Servicio de Solicitudes — /api/requests
import api from './api';
import type { Request } from '../types/api';

export const requestService = {
  // POST /api/requests (ACT-04)
  create: async (data: {
    equipmentId: number;
    teacherId: number;
    dueDate: string;
    reason: string;
  }): Promise<Request> => {
    const response = await api.post('/requests', data);
    return response.data;
  },

  // GET /api/requests (ACT-01, ACT-02, ACT-03, ACT-04)
  list: async (): Promise<Request[]> => {
    const response = await api.get('/requests');
    return response.data;
  },

  // POST /api/requests/:id/cancel (ACT-04)
  cancel: async (id: number): Promise<Request> => {
    const response = await api.post(`/requests/${id}/cancel`);
    return response.data;
  },

  // POST /api/requests/:id/approve (ACT-03)
  approve: async (id: number): Promise<Request> => {
    const response = await api.post(`/requests/${id}/approve`);
    return response.data;
  },

  // POST /api/requests/:id/reject (ACT-03)
  reject: async (id: number, reason: string): Promise<Request> => {
    const response = await api.post(`/requests/${id}/reject`, { reason });
    return response.data;
  },

  // POST /api/requests/:id/cancel-by-assistant (ACT-02)
  cancelByAssistant: async (id: number): Promise<Request> => {
    const response = await api.post(`/requests/${id}/cancel-by-assistant`);
    return response.data;
  },
};