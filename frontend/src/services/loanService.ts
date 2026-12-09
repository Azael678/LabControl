// Servicio de Préstamos — /api/loans
import api from './api';
import type { Loan } from '../types/api';

export const loanService = {
  // GET /api/loans/pending-delivery (ACT-02)
  pendingDelivery: async (): Promise<Loan[]> => {
    const response = await api.get('/loans/pending-delivery');
    return response.data;
  },

  // GET /api/loans/active (ACT-02)
  active: async (): Promise<Loan[]> => {
    const response = await api.get('/loans/active');
    return response.data;
  },

  // POST /api/loans/:id/deliver (ACT-02)
  deliver: async (id: number, notes: string): Promise<Loan> => {
    const response = await api.post(`/loans/${id}/deliver`, { notes });
    return response.data;
  },

  // POST /api/loans/:id/return (ACT-02)
  returnLoan: async (id: number, data: {
    notes: string;
    hasDamage: boolean;
    damageDescription: string;
  }): Promise<Loan> => {
    const response = await api.post(`/loans/${id}/return`, data);
    return response.data;
  },
};