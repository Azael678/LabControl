// Servicio de Historial — /api/history
import api from './api';

import type { HistoryResponse } from '../types/api';

export const historyService = {
  // GET /api/history/equipment/:id (ACT-01, ACT-02 via history:read_lab)
  equipment: async (id: number): Promise<HistoryResponse> => {
    const response = await api.get(`/history/equipment/${id}`);
    return response.data;
  },

  // GET /api/history/student/:id (ACT-01, ACT-04)
  student: async (id: number): Promise<HistoryResponse> => {
    const response = await api.get(`/history/student/${id}`);
    return response.data;
  },
};