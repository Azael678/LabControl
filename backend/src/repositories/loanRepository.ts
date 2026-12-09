import { prisma } from '../lib/prisma';
import { LoanStatus, EquipmentStatus, Prisma } from '@prisma/client';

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

  findOverdueListByStudentId: (studentId: number, now: Date, tx?: Prisma.TransactionClient) => {
    const client = tx ?? prisma;
    return client.loan.findMany({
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
      orderBy: { dueDate: 'asc' },
    });
  },

  findAllActive: () =>
    prisma.loan.findMany({
      where: { status: 'EnPrestamo' },
      include: {
        equipment: {
          include: { laboratory: true },
        },
        student: { select: { id: true, name: true, email: true } },
        loanRequest: true,
      },
      orderBy: { dueDate: 'asc' },
    }),

  findByEquipmentId: (equipmentId: number) =>
    prisma.loan.findMany({
      where: { equipmentId },
      include: {
        student: { select: { id: true, name: true, email: true } },
        loanRequest: {
          include: {
            teacher: { select: { id: true, name: true, email: true } },
          },
        },
        incident: true,
      },
      orderBy: { createdAt: 'desc' },
    }),

  findActiveByStudentId: (studentId: number) =>
    prisma.loan.findMany({
      where: {
        studentId,
        status: 'EnPrestamo',
      },
      include: {
        equipment: true,
        loanRequest: true,
      },
      orderBy: { dueDate: 'asc' },
    }),

  findAllByStudentId: (studentId: number) =>
    prisma.loan.findMany({
      where: { studentId },
      include: {
        equipment: true,
        loanRequest: true,
        incident: true,
      },
      orderBy: { createdAt: 'desc' },
    }),

  findActiveCount: () =>
    prisma.loan.count({
      where: { status: 'EnPrestamo' },
    }),

  findOverdueCount: async (now: Date) =>
    prisma.loan.count({
      where: {
        status: 'EnPrestamo',
        dueDate: { lt: now },
      },
    }),


  findActiveByLab: (laboratoryId: number) =>
    prisma.loan.findMany({
      where: {
        status: 'EnPrestamo',
        equipment: { laboratoryId },
      },
      include: {
        equipment: true,
        student: true,
        loanRequest: true,
      },
      orderBy: { createdAt: 'desc' },
    }),

  deliverTransaction: (tx: Prisma.TransactionClient, loanId: number, userId: number) =>
    tx.loan.update({
      where: { id: loanId },
      data: {
        status: 'EnPrestamo',
        deliveredBy: userId,
        deliveredAt: new Date(),
      },
      include: {
        equipment: true,
        student: true,
        loanRequest: true,
      },
    }),

  updateEquipmentStatus: (tx: Prisma.TransactionClient, equipmentId: number, status: EquipmentStatus) =>
    tx.equipment.update({
      where: { id: equipmentId },
      data: { status },
    }),

  returnLoanTransaction: async (
    tx: Prisma.TransactionClient,
    loanId: number,
    userId: number,
    data: {
      notes?: string;
      hasDamage: boolean;
      damageDescription?: string;
    }
  ) => {
    const loan = await tx.loan.findUnique({ where: { id: loanId } });
    if (!loan) throw new Error('Loan not found');

    if (data.hasDamage) {
      const updatedLoan = await tx.loan.update({
        where: { id: loanId },
        data: {
          status: 'ConIncidencia',
          returnNotes: data.notes ?? null,
          returnedBy: userId,
          returnedAt: new Date(),
        },
        include: {
          equipment: true,
          student: true,
          loanRequest: true,
        },
      });

      await tx.equipment.update({
        where: { id: loan.equipmentId },
        data: { status: 'Danado' },
      });

      const incident = await tx.incident.create({
        data: {
          loanId,
          equipmentId: loan.equipmentId,
          studentId: loan.studentId,
          status: 'Abierta',
          damageDescription: data.damageDescription,
          reportedBy: userId,
        },
      });

      return { loan: updatedLoan, incident };
    } else {
      const updatedLoan = await tx.loan.update({
        where: { id: loanId },
        data: {
          status: 'Devuelto',
          returnNotes: data.notes ?? null,
          returnedBy: userId,
          returnedAt: new Date(),
        },
        include: {
          equipment: true,
          student: true,
          loanRequest: true,
        },
      });

      await tx.equipment.update({
        where: { id: loan.equipmentId },
        data: { status: 'Disponible' },
      });

      return { loan: updatedLoan };
    }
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
