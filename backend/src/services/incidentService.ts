import { incidentRepository } from '../repositories/incidentRepository';
import { AppError } from '../utils/AppError';
import { ExpressUser } from '../types/express';

export const incidentService = {
  list: async (user: ExpressUser) => {
    if (user.role === 'ACT-01') {
      return incidentRepository.findAll();
    }

    if (user.role === 'ACT-02') {
      if (!user.laboratoryId) {
        return [];
      }
      return incidentRepository.findByLab(user.laboratoryId);
    }

    if (user.role === 'ACT-04') {
      return incidentRepository.findByStudent(user.id);
    }

    return [];
  },

  resolve: async (
    incidentId: number,
    data: {
      resolutionNotes: string;
      newEquipmentStatus: 'Disponible' | 'EnMantenimiento' | 'DadoDeBaja';
    },
    user: ExpressUser
  ) => {
    if (user.role !== 'ACT-01') {
      throw new AppError(403, 'FORBIDDEN', 'Solo el administrador puede cerrar incidencias');
    }

    return prisma.$transaction(async (tx) => {
      return incidentRepository.resolveTransaction(tx, incidentId, user.id, data);
    });
  },
};

import { prisma } from '../lib/prisma';
