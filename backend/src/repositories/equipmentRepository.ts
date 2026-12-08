import { prisma } from '../lib/prisma';
import { EquipmentStatus } from '@prisma/client';

export const equipmentRepository = {
  findAll: (filters: {
    laboratoryId?: number;
    category?: string;
    status?: EquipmentStatus;
    search?: string;
  }) => {
    const where: any = {};
    if (filters.laboratoryId) where.laboratoryId = filters.laboratoryId;
    if (filters.category) where.category = filters.category;
    if (filters.status) where.status = filters.status;
    if (filters.search) {
      where.OR = [
        { codigoInstitucional: { contains: filters.search } },
        { name: { contains: filters.search } },
      ];
    }
    return prisma.equipment.findMany({ where, orderBy: { codigoInstitucional: 'asc' } });
  },

  findById: (id: number) =>
    prisma.equipment.findUnique({ where: { id } }),

  findByCodigoInstitucional: (codigo: string) =>
    prisma.equipment.findUnique({ where: { codigoInstitucional: codigo } }),

  create: (data: {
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
  }) =>
    prisma.equipment.create({ data }),

  update: (id: number, data: {
    name?: string;
    brand?: string;
    model?: string;
    category?: string;
    description?: string;
    status?: EquipmentStatus;
    statusReason?: string;
    laboratoryId?: number;
  }) =>
    prisma.equipment.update({ where: { id }, data }),

  changeStatus: (id: number, status: EquipmentStatus, statusReason?: string) =>
    prisma.equipment.update({
      where: { id },
      data: { status, statusReason },
    }),

  hasActiveLoanOrOpenIncident: async (equipmentId: number): Promise<boolean> => {
    const activeLoan = await prisma.loan.findFirst({
      where: {
        equipmentId,
        status: { in: ['Reservado', 'EnPrestamo'] },
      },
    });
    if (activeLoan) return true;

    const openIncident = await prisma.incident.findFirst({
      where: {
        equipmentId,
        status: 'Abierta',
      },
    });
    if (openIncident) return true;

    return false;
  },

  countLoansOrIncidents: async (equipmentId: number): Promise<number> => {
    const [loans, incidents] = await Promise.all([
      prisma.loan.count({ where: { equipmentId } }),
      prisma.incident.count({ where: { equipmentId } }),
    ]);
    return loans + incidents;
  },
};