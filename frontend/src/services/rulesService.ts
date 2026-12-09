// Servicio de Reglas — /api/rules
import api from './api';

interface BlockStatusResponse {
  isBlocked: boolean;
  reason: string | null;
}

export const rulesService = {
  // GET /api/rules/block-status (ACT-04)
  blockStatus: async (): Promise<{ blocked: boolean; reasons: string[] }> => {
    const response = await api.get<BlockStatusResponse>('/rules/block-status');
    return {
      blocked: response.data.isBlocked,
      reasons: response.data.reason ? [response.data.reason] : [],
    };
  },
};