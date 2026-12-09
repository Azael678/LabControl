import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { equipmentRepository } from './equipmentRepository';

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

  findAllOpenByStudentId: (studentId: number, tx?: Prisma.TransactionClient) => {
    const client = tx ?? prisma;
    return client.incident.findMany({
      where: {
        studentId,
        status: 'Abierta',
      },
      include: {
        equipment: {
          select: { id: true, codigoInstitucional: true, name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  findByEquipmentId: (equipmentId: number) =>
    prisma.incident.findMany({
      where: { equipmentId },
      include: {
        student: { select: { id: true, name: true, email: true } },
        loan: true,
      },
      orderBy: { createdAt: 'desc' },
    }),

  countOpen: () =>
    prisma.incident.count({
      where: { status: 'Abierta' },
    }),

  findAll: () =>
    prisma.incident.findMany({
      include: {
        equipment: true,
        student: { select: { id: true, name: true, email: true } },
        loan: true,
      },
      orderBy: { createdAt: 'desc' },
    }),

  findByLab: (laboratoryId: number) =>
    prisma.incident.findMany({
      where: {
        equipment: { laboratoryId },
      },
      include: {
        equipment: true,
        student: { select: { id: true, name: true, email: true } },
        loan: true,
      },
      orderBy: { createdAt: 'desc' },
    }),

  findByStudent: (studentId: number) =>
    prisma.incident.findMany({
      where: { studentId },
      include: {
        equipment: true,
        loan: true,
      },
      orderBy: { createdAt: 'desc' },
    }),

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

  resolveTransaction: async (
    tx: Prisma.TransactionClient,
    incidentId: number,
    userId: number,
    data: {
      resolutionNotes: string;
      newEquipmentStatus: 'Disponible' | 'EnMantenimiento' | 'DadoDeBaja';
    }
  ) => {
    const incident = await tx.incident.findUnique({
      where: { id: incidentId },
      include: { equipment: true },
    });

    if (!incident) {
      throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Incidencia no encontrada');
    }

    if (incident.status !== 'Abierta') {
      throw new AppError(
        409,
        'INCIDENT_ALREADY_CLOSED',
        'La incidencia ya fue cerrada previamente'
      );
    }

    // RN-07: si el nuevo estado es DadoDeBaja, verificar que no haya préstamo activo ni incidencia abierta
    // EXCLUYENDO la incidencia actual (ya se va a cerrar en esta transacción)
    if (data.newEquipmentStatus === 'DadoDeBaja') {
      const hasActive = await equipmentRepository.hasActiveLoanOrOpenIncidentExcludingIncident(
        incident.equipmentId,
        incidentId,
        tx
      );
      if (hasActive) {
        throw new AppError(
          409,
          'EQUIPMENT_IN_USE',
          'No se puede dar de baja: equipo en uso o con incidencia abierta'
        );
      }
    }

    const updatedIncident = await tx.incident.update({
      where: { id: incidentId },
      data: {
        status: 'Cerrada',
        resolutionNotes: data.resolutionNotes,
        resolvedBy: userId,
        resolvedAt: new Date(),
      },
      include: {
        equipment: true,
        student: { select: { id: true, name: true, email: true } },
        loan: true,
      },
    });

    await tx.equipment.update({
      where: { id: incident.equipmentId },
      data: { status: data.newEquipmentStatus },
    });

    return updatedIncident;
  },
};
