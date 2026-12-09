import { labRepository } from '../repositories/labRepository';
import { AppError } from '../utils/AppError';

export const labService = {
  getAll: () => labRepository.findAll(),

  create: async (data: { name: string; activo?: boolean }) => {
    const existing = await labRepository.findByName(data.name);
    if (existing) {
      throw new AppError(409, 'LAB_DUPLICATE', 'Nombre de laboratorio duplicado');
    }
    return labRepository.create(data);
  },

  update: async (id: number, data: { name?: string; activo?: boolean }) => {
    const existing = await labRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'LAB_NOT_FOUND', 'Laboratorio no encontrado');
    }
    if (data.name && data.name !== existing.name) {
      const nameTaken = await labRepository.findByName(data.name);
      if (nameTaken) {
        throw new AppError(409, 'LAB_DUPLICATE', 'Nombre de laboratorio duplicado');
      }
    }
    return labRepository.update(id, data);
  },

  toggleActive: async (id: number, activo: boolean) => {
    const existing = await labRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'LAB_NOT_FOUND', 'Laboratorio no encontrado');
    }
    return labRepository.toggleActive(id, activo);
  },
};

export const laboratoryService = labService;
