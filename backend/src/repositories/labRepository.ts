import { prisma } from '../lib/prisma';

export const labRepository = {
  findAll: () =>
    prisma.laboratory.findMany({ orderBy: { name: 'asc' } }),

  findById: (id: number) =>
    prisma.laboratory.findUnique({ where: { id } }),

  findByName: (name: string) =>
    prisma.laboratory.findUnique({ where: { name } }),

  create: (data: { name: string; activo?: boolean }) =>
    prisma.laboratory.create({ data }),

  update: (id: number, data: { name?: string; activo?: boolean }) =>
    prisma.laboratory.update({ where: { id }, data }),

  toggleActive: (id: number, activo: boolean) =>
    prisma.laboratory.update({ where: { id }, data: { activo } }),
};

export const laboratoryRepository = labRepository;
