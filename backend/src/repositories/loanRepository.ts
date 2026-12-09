import { prisma } from '../lib/prisma';
import { LoanStatus, Prisma } from '@prisma/client';

export const loanRepository = {
  findOverdueByStudentId: (studentId: number, now: Date, tx?: Prisma.TransactionClient) => {
    const client = tx ?? prisma;
    return client.loan.findFirst({
      where: {
        studentId,
        status: 'EnPrestamo',
        dueDate: { lt: now },
      },
      include: {
        equipment: {
          select: { id: true, codigoInstitucional: true, name: true },
        },
      },
    });
  },

  findByRequestId: (loanRequestId: number, tx?: Prisma.TransactionClient) => {
    const client = tx ?? prisma;
    return client.loan.findUnique({
      where: { loanRequestId },
      include: {
        equipment: true,
      },
    });
  },

  findById: (id: number, tx?: Prisma.TransactionClient) => {
    const client = tx ?? prisma;
    return client.loan.findUnique({
      where: { id },
      include: {
        equipment: true,
        student: true,
        loanRequest: true,
      },
    });
  },

  findActiveByEquipmentId: (equipmentId: number, tx?: Prisma.TransactionClient) => {
    const client = tx ?? prisma;
    return client.loan.findFirst({
      where: {
        equipmentId,
        status: { in: ['Reservado', 'EnPrestamo'] },
      },
    });
  },

  create: (
    data: {
      loanRequestId: number;
      equipmentId: number;
      studentId: number;
      status?: LoanStatus;
      dueDate: Date;
    },
    tx?: Prisma.TransactionClient
  ) => {
    const client = tx ?? prisma;
    return client.loan.create({ data });
  },

  updateStatus: (id: number, status: LoanStatus, tx?: Prisma.TransactionClient) => {
    const client = tx ?? prisma;
    return client.loan.update({
      where: { id },
      data: { status },
    });
  },
};
