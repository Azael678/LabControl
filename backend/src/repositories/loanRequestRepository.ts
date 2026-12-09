import { prisma } from '../lib/prisma';
import { RequestStatus, EquipmentStatus, Prisma } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { rulesEngine } from '../services/rulesEngine';

const requestInclude = {
  equipment: {
    include: {
      laboratory: true,
    },
  },
  student: {
    select: { id: true, name: true, email: true },
  },
  teacher: {
    select: { id: true, name: true, email: true },
  },
  loan: true,
};

export const loanRequestRepository = {
  findById: (id: number, tx?: Prisma.TransactionClient) => {
    const client = tx ?? prisma;
    return client.loanRequest.findUnique({
      where: { id },
      include: requestInclude,
    });
  },

  findByStudentId: (studentId: number) =>
    prisma.loanRequest.findMany({
      where: { studentId },
      include: requestInclude,
      orderBy: { createdAt: 'desc' },
    }),

  findByTeacherId: (teacherId: number) =>
    prisma.loanRequest.findMany({
      where: { teacherId },
      include: requestInclude,
      orderBy: { createdAt: 'desc' },
    }),

  findByEquipmentId: (equipmentId: number) =>
    prisma.loanRequest.findMany({
      where: { equipmentId },
      include: requestInclude,
      orderBy: { createdAt: 'desc' },
    }),

  findAll: (filters?: {
    status?: RequestStatus;
    teacherId?: number;
    studentId?: number;
    laboratoryId?: number;
  }) => {
    const where: Prisma.LoanRequestWhereInput = {};
    if (filters?.status) where.status = filters.status;
    if (filters?.teacherId) where.teacherId = filters.teacherId;
    if (filters?.studentId) where.studentId = filters.studentId;
    if (filters?.laboratoryId) {
      where.equipment = { laboratoryId: filters.laboratoryId };
    }
    return prisma.loanRequest.findMany({
      where,
      include: requestInclude,
      orderBy: { createdAt: 'desc' },
    });
  },

  findPendingDeliveryByLab: (laboratoryId: number) =>
    prisma.loan.findMany({
      where: {
        status: 'Reservado',
        loanRequest: { status: 'Aprobada' },
        equipment: { laboratoryId },
      },
      include: {
        equipment: {
          include: {
            laboratory: true,
          },
        },
        student: {
          select: { id: true, name: true, email: true },
        },
        loanRequest: {
          select: {
            id: true,
            teacher: { select: { id: true, name: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),

  create: (
    data: {
      equipmentId: number;
      studentId: number;
      teacherId: number;
      dueDate: Date;
      reason: string;
    },
    tx?: Prisma.TransactionClient
  ) => {
    const client = tx ?? prisma;
    return client.loanRequest.create({
      data: { ...data, status: 'Pendiente' },
      include: requestInclude,
    });
  },

  updateStatus: (
    id: number,
    status: RequestStatus,
    extra?: { cancelledBy?: number; rejectionReason?: string },
    tx?: Prisma.TransactionClient
  ) => {
    const client = tx ?? prisma;
    return client.loanRequest.update({
      where: { id },
      data: {
        status,
        cancelledBy: extra?.cancelledBy,
        rejectionReason: extra?.rejectionReason,
      },
      include: requestInclude,
    });
  },

  cancelApprovedTransaction: async (
    requestId: number,
    loanId: number,
    equipmentId: number,
    cancelledBy: number
  ) => {
    return prisma.$transaction(async (tx) => {
      const updatedRequest = await tx.loanRequest.update({
        where: { id: requestId },
        data: { status: 'Cancelada', cancelledBy },
        include: requestInclude,
      });

      await tx.loan.update({
        where: { id: loanId },
        data: { status: 'Cancelado' },
      });

      await tx.equipment.update({
        where: { id: equipmentId },
        data: { status: 'Disponible' },
      });

      return updatedRequest;
    });
  },

  approveWithLockTransaction: async (requestId: number, teacherId: number) => {
    try {
      return await prisma.$transaction(async (tx) => {
        const request = await tx.loanRequest.findUnique({
          where: { id: requestId },
          include: requestInclude,
        });

        if (!request) {
          throw new AppError(404, 'REQUEST_NOT_FOUND', 'Solicitud no encontrada');
        }

        if (request.teacherId !== teacherId) {
          throw new AppError(
            403,
            'FORBIDDEN',
            'No tiene permiso para autorizar esta solicitud: no es el docente asignado'
          );
        }

        if (request.status !== 'Pendiente') {
          throw new AppError(
            409,
            'REQUEST_ALREADY_PROCESSED',
            'La solicitud ya fue atendida o procesada previamente'
          );
        }

        const lockedRows = await tx.$queryRaw<Array<{ id: number; status: EquipmentStatus }>>`
          SELECT id, status FROM "equipments" WHERE id = ${request.equipmentId} FOR UPDATE
        `;

        if (!lockedRows || lockedRows.length === 0) {
          throw new AppError(404, 'EQUIPMENT_NOT_FOUND', 'Equipo no encontrado');
        }

        const lockedEquipment = lockedRows[0];
        if (lockedEquipment.status !== 'Disponible') {
          throw new AppError(
            409,
            'EQUIPMENT_NOT_AVAILABLE',
            'El equipo ya no está disponible para préstamo'
          );
        }

        await rulesEngine.assertStudentNotBlocked(request.studentId, tx);

        const updatedRequest = await tx.loanRequest.update({
          where: { id: requestId },
          data: { status: 'Aprobada' },
          include: requestInclude,
        });

        const createdLoan = await tx.loan.create({
          data: {
            loanRequestId: request.id,
            equipmentId: request.equipmentId,
            studentId: request.studentId,
            status: 'Reservado',
            dueDate: request.dueDate,
          },
        });

        await tx.equipment.update({
          where: { id: request.equipmentId },
          data: { status: 'Reservado' },
        });

        return { request: updatedRequest, loan: createdLoan };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppError(
          409,
          'EQUIPMENT_ALREADY_RESERVED',
          'Conflicto de asignación: el equipo ya fue reservado por otra solicitud'
        );
      }
      throw error;
    }
  },
};
