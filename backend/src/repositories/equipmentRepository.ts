import { prisma } from '../lib/prisma';
import { EquipmentStatus, Prisma } from '@prisma/client';

const equipmentInclude = {
  laboratory: {
    select: {
      id: true,
      name: true,
      activo: true,
    },
  },
};

export const equipmentRepository = {
  findAll: (filters: {
    laboratoryId?: number;
    category?: string;
    status?: EquipmentStatus;
    search?: string;
  }) => {
    const where: Prisma.EquipmentWhereInput = {};
    if (filters.laboratoryId) where.laboratoryId = filters.laboratoryId;
    if (filters.category) where.category = filters.category;
    if (filters.status) where.status = filters.status;
    if (filters.search) {
      where.OR = [
        { codigoInstitucional: { contains: filters.search, mode: 'insensitive' } },
        { name: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    return prisma.equipment.findMany({
      where,
      include: equipmentInclude,
      orderBy: { codigoInstitucional: 'asc' },
    });
  },

  findById: (id: number) =>
    prisma.equipment.findUnique({
      where: { id },
      include: equipmentInclude,
    }),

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
    prisma.equipment.create({
      data,
      include: equipmentInclude,
    }),

  update: (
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
  ) =>
    prisma.equipment.update({
      where: { id },
      data,
      include: equipmentInclude,
    }),

  changeStatus: (id: number, status: EquipmentStatus, statusReason?: string) =>
    prisma.equipment.update({
      where: { id },
      data: { status, statusReason },
      include: equipmentInclude,
    }),

  hasActiveLoanOrOpenIncident: async (equipmentId: number): Promise<boolean> => {
    const activeLoan = await prisma.loan.findFirst({
      where: {
        equipmentId,
        status: { in: ['Reservado', 'EnPrestamo'] },
      },
    });
    if (activeLoan) return true;

    const approvedRequest = await prisma.loanRequest.findFirst({
      where: {
        equipmentId,
        status: 'Aprobada',
        OR: [
          { loan: { is: null } },
          { loan: { is: { status: 'Reservado' } } },
        ],
      },
    });
    if (approvedRequest) return true;

    const openIncident = await prisma.incident.findFirst({
      where: {
        equipmentId,
        status: 'Abierta',
      },
    });
    if (openIncident) return true;

    return false;
  },

  hasActiveLoanOrOpenIncidentExcludingIncident: async (
    equipmentId: number,
    excludeIncidentId: number,
    tx?: Prisma.TransactionClient
  ): Promise<boolean> => {
    const client = tx ?? prisma;
    const activeLoan = await client.loan.findFirst({
      where: {
        equipmentId,
        status: { in: ['Reservado', 'EnPrestamo'] },
      },
    });
    if (activeLoan) return true;

    const openIncident = await client.incident.findFirst({
      where: {
        equipmentId,
        status: 'Abierta',
        NOT: { id: excludeIncidentId },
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

  countByStatus: () =>
    prisma.equipment.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
};
