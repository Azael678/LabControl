import { laboratoryRepository } from '../repositories/laboratoryRepository';
import { AppError } from '../utils/AppError';

export const laboratoryService = {
  getAll: () => laboratoryRepository.findAll(),

  create: async (data: { name: string; activo?: boolean }) => {
    const existing = await laboratoryRepository.findByName(data.name);
    if (existing) {
      throw new AppError(409, 'LAB_DUPLICATE', 'Nombre de laboratorio duplicado');
    }
    return laboratoryRepository.create(data);
  },

  update: async (id: number, data: { name?: string; activo?: boolean }) => {
    const existing = await laboratoryRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'LAB_NOT_FOUND', 'Laboratorio no encontrado');
    }
    if (data.name && data.name !== existing.name) {
      const nameTaken = await laboratoryRepository.findByName(data.name);
      if (nameTaken) {
        throw new AppError(409, 'LAB_DUPLICATE', 'Nombre de laboratorio duplicado');
      }
    }
    return laboratoryRepository.update(id, data);
  },

  toggleActive: async (id: number, activo: boolean) => {
    const existing = await laboratoryRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'LAB_NOT_FOUND', 'Laboratorio no encontrado');
    }
    return laboratoryRepository.toggleActive(id, activo);
  },
};