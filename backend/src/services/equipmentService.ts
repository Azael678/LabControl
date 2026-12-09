import { equipmentRepository } from '../repositories/equipmentRepository';
import { laboratoryRepository } from '../repositories/laboratoryRepository';
import { AppError } from '../utils/AppError';
import { EquipmentStatus } from '@prisma/client';
import { ExpressUser } from '../types/express';

export const equipmentService = {
  getAll: (
    filters: {
      laboratoryId?: number;
      category?: string;
      status?: EquipmentStatus;
      search?: string;
    },
    user?: ExpressUser
  ) => {
    const queryFilters = { ...filters };
    if (user?.role === 'ACT-02') {
      if (!user.laboratoryId) {
        return Promise.resolve([]);
      }
      queryFilters.laboratoryId = user.laboratoryId;
    }
    return equipmentRepository.findAll(queryFilters);
  },

  getById: async (id: number, user?: ExpressUser) => {
    const equipment = await equipmentRepository.findById(id);
    if (!equipment) {
      throw new AppError(404, 'EQUIPMENT_NOT_FOUND', 'Equipo no encontrado');
    }

    if (user?.role === 'ACT-02') {
      if (!user.laboratoryId || equipment.laboratoryId !== user.laboratoryId) {
        throw new AppError(403, 'FORBIDDEN', 'El equipo no pertenece a su laboratorio asignado');
      }
    }

    return equipment;
  },

  create: async (data: {
    codigoInstitucional: string;
    name: string;
    brand: string;
    model: string;
    category: string;
    description?: string;
    status?: EquipmentStatus;
    statusReason?: string;
    laboratoryId: number;
    createdBy: number;
  }) => {
    const lab = await laboratoryRepository.findById(data.laboratoryId);
    if (!lab) {
      throw new AppError(400, 'INVALID_REFERENCE', 'El laboratorio especificado no existe');
    }

    // La restricción UNIQUE de BD en codigoInstitucional detecta duplicados (P2002 -> 409)
    return equipmentRepository.create(data);
  },

  update: async (
    id: number,
    data: {
      codigoInstitucional?: string;
      name?: string;
      brand?: string;
      model?: string;
      category?: string;
      description?: string;
      laboratoryId?: number;
    }
  ) => {
    const existing = await equipmentRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'EQUIPMENT_NOT_FOUND', 'Equipo no encontrado');
    }

    if (data.laboratoryId !== undefined) {
      const lab = await laboratoryRepository.findById(data.laboratoryId);
      if (!lab) {
        throw new AppError(400, 'INVALID_REFERENCE', 'El laboratorio especificado no existe');
      }
    }

    return equipmentRepository.update(id, data);
  },

  changeStatus: async (id: number, status: EquipmentStatus, statusReason?: string) => {
    const existing = await equipmentRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'EQUIPMENT_NOT_FOUND', 'Equipo no encontrado');
    }

    // RN-07: bloquear baja lógica si hay reserva/préstamo activo o incidencia abierta;
    // también impedir cambios administrativos mientras esté reservado/en préstamo activo
    const hasActive = await equipmentRepository.hasActiveLoanOrOpenIncident(id);
    if (status === 'DadoDeBaja' && hasActive) {
      throw new AppError(
        409,
        'EQUIPMENT_IN_USE',
        'No se puede dar de baja: equipo en uso o con incidencia abierta'
      );
    }

    if (existing.status === 'Reservado' || existing.status === 'EnPrestamo') {
      throw new AppError(
        409,
        'EQUIPMENT_IN_USE',
        'No se puede cambiar el estado administrativamente mientras el equipo está reservado o en préstamo'
      );
    }

    return equipmentRepository.changeStatus(id, status, statusReason);
  },

  hasHistory: async (equipmentId: number): Promise<boolean> => {
    const count = await equipmentRepository.countLoansOrIncidents(equipmentId);
    return count > 0;
  },
};

