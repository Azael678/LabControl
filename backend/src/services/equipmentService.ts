import { equipmentRepository } from '../repositories/equipmentRepository';
import { AppError } from '../utils/AppError';
import { EquipmentStatus } from '@prisma/client';

export const equipmentService = {
  getAll: (filters: {
    laboratoryId?: number;
    category?: string;
    status?: EquipmentStatus;
    search?: string;
  }) => equipmentRepository.findAll(filters),

  getById: async (id: number) => {
    const equipment = await equipmentRepository.findById(id);
    if (!equipment) {
      throw new AppError(404, 'EQUIPMENT_NOT_FOUND', 'Equipo no encontrado');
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
    const existing = await equipmentRepository.findByCodigoInstitucional(
      data.codigoInstitucional
    );
    if (existing) {
      throw new AppError(409, 'EQUIPMENT_CODE_DUPLICATE', 'Código institucional duplicado');
    }
    return equipmentRepository.create(data);
  },

  update: async (id: number, data: {
    name?: string;
    brand?: string;
    model?: string;
    category?: string;
    description?: string;
    status?: EquipmentStatus;
    statusReason?: string;
    laboratoryId?: number;
  }) => {
    const existing = await equipmentRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'EQUIPMENT_NOT_FOUND', 'Equipo no encontrado');
    }
    return equipmentRepository.update(id, data);
  },

  changeStatus: async (id: number, status: EquipmentStatus, statusReason?: string) => {
    const existing = await equipmentRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'EQUIPMENT_NOT_FOUND', 'Equipo no encontrado');
    }

    // RN-07: bloquear baja lógica si hay préstamo activo o incidencia abierta
    if (status === 'DadoDeBaja') {
      const hasActive = await equipmentRepository.hasActiveLoanOrOpenIncident(id);
      if (hasActive) {
        throw new AppError(
          409,
          'EQUIPMENT_IN_USE',
          'No se puede dar de baja: equipo tiene préstamo activo o incidencia abierta'
        );
      }
    }

    return equipmentRepository.changeStatus(id, status, statusReason);
  },

  hasHistory: async (equipmentId: number): Promise<boolean> => {
    const count = await equipmentRepository.countLoansOrIncidents(equipmentId);
    return count > 0;
  },
};