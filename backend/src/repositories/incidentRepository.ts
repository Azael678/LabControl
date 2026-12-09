import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';

export const incidentRepository = {
  findOpenByStudentId: (studentId: number, tx?: Prisma.TransactionClient) => {
    const client = tx ?? prisma;
    return client.incident.findFirst({
      where: {
        studentId,
        status: 'Abierta',
      },
      include: {
        equipment: {
          select: { id: true, codigoInstitucional: true, name: true },
        },
      },
    });
  },

  findById: (id: number) =>
    prisma.incident.findUnique({
      where: { id },
      include: {
        equipment: true,
        student: true,
        loan: true,
      },
    }),

  countOpenByEquipmentId: (equipmentId: number, tx?: Prisma.TransactionClient) => {
    const client = tx ?? prisma;
    return client.incident.count({
      where: {
        equipmentId,
        status: 'Abierta',
      },
    });
  },
};
