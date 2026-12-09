// Servicio de Incidencias — /api/incidents
import api from './api';
import type { Incident } from '../types/api';

export const incidentService = {
  // GET /api/incidents (ACT-01, ACT-02, ACT-04)
  list: async (): Promise<Incident[]> => {
    const response = await api.get('/incidents');
    return response.data;
  },

  // PATCH /api/incidents/:id/resolve (ACT-01)
  resolve: async (id: number, data: {
    resolutionNotes: string;
    newEquipmentStatus: 'Disponible' | 'EnMantenimiento' | 'DadoDeBaja';
  }): Promise<Incident> => {
    const response = await api.patch(`/incidents/${id}/resolve`, data);
    return response.data;
  },
};