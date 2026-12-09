// Servicio de Reglas — /api/rules
import api from './api';

export const rulesService = {
  // GET /api/rules/block-status (ACT-04)
  blockStatus: async (): Promise<{ blocked: boolean; reasons: string[] }> => {
    const response = await api.get('/rules/block-status');
    return response.data;
  },
};