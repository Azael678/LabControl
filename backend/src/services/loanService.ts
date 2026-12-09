import { loanRepository } from '../repositories/loanRepository';
import { loanRequestRepository } from '../repositories/loanRequestRepository';
import { equipmentRepository } from '../repositories/equipmentRepository';
import { incidentRepository } from '../repositories/incidentRepository';
import { rulesEngine } from './rulesEngine';
import { AppError } from '../utils/AppError';
import { ExpressUser } from '../types/express';
import { LoanStatus, RequestStatus, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';

export const loanService = {
  deliver: async (loanId: number, user: ExpressUser) => {
    const loan = await loanRepository.findById(loanId);
    if (!loan) {
      throw new AppError(404, 'LOAN_NOT_FOUND', 'Préstamo no encontrado');
    }

    if (user.role !== 'ACT-02') {
      throw new AppError(403, 'FORBIDDEN', 'Solo el encargado de laboratorio puede entregar equipos');
    }

    if (!user.laboratoryId || loan.equipment.laboratoryId !== user.laboratoryId) {
      throw new AppError(403, 'FORBIDDEN', 'El equipo no pertenece a su laboratorio asignado');
    }

    if (loan.status !== 'Reservado') {
      throw new AppError(409, 'INVALID_LOAN_STATUS', 'El préstamo no está en estado Reservado');
    }

    return prisma.$transaction(async (tx) => {
      const updatedLoan = await loanRepository.deliverTransaction(tx, loanId, user.id);
      await loanRepository.updateEquipmentStatus(tx, loan.equipmentId, 'EnPrestamo');
      return updatedLoan;
    });
  },

  returnLoan: async (
    loanId: number,
    user: ExpressUser,
    data: {
      notes?: string;
      hasDamage: boolean;
      damageDescription?: string;
    }
  ) => {
    const loan = await loanRepository.findById(loanId);
    if (!loan) {
      throw new AppError(404, 'LOAN_NOT_FOUND', 'Préstamo no encontrado');
    }

    if (user.role !== 'ACT-02') {
      throw new AppError(403, 'FORBIDDEN', 'Solo el encargado de laboratorio puede recibir equipos');
    }

    if (!user.laboratoryId || loan.equipment.laboratoryId !== user.laboratoryId) {
      throw new AppError(403, 'FORBIDDEN', 'El equipo no pertenece a su laboratorio asignado');
    }

    if (loan.status !== 'EnPrestamo') {
      throw new AppError(409, 'INVALID_LOAN_STATUS', 'El préstamo no está en estado EnPrestamo');
    }

    if (data.hasDamage && (!data.damageDescription || data.damageDescription.length === 0)) {
      throw new AppError(
        400,
        'DAMAGE_DESCRIPTION_REQUIRED',
        'La descripción del daño es requerida cuando se reporta daño'
      );
    }

    return prisma.$transaction(async (tx) => {
      return loanRepository.returnLoanTransaction(tx, loanId, user.id, data);
    });
  },

  cancelByAssistant: async (requestId: number, user: ExpressUser) => {
    if (user.role !== 'ACT-02') {
      throw new AppError(403, 'FORBIDDEN', 'Solo el encargado de laboratorio puede cancelar solicitudes');
    }

    const request = await loanRequestRepository.findById(requestId);
    if (!request) {
      throw new AppError(404, 'REQUEST_NOT_FOUND', 'Solicitud no encontrada');
    }

    if (!user.laboratoryId || request.equipment.laboratoryId !== user.laboratoryId) {
      throw new AppError(403, 'FORBIDDEN', 'El equipo no pertenece a su laboratorio asignado');
    }

    if (request.status !== 'Aprobada') {
      throw new AppError(
        409,
        'INVALID_REQUEST_STATUS',
        'La solicitud no está en estado Aprobada'
      );
    }

    const loan = await loanRepository.findByRequestId(request.id);
    if (!loan || loan.status !== 'Reservado') {
      throw new AppError(
        409,
        'INVALID_LOAN_STATUS',
        'No se puede cancelar: el préstamo no está en estado Reservado o ya fue entregado'
      );
    }

    return loanRequestRepository.cancelApprovedTransaction(
      request.id,
      loan.id,
      request.equipmentId,
      user.id
    );
  },

  getPendingDelivery: async (user: ExpressUser) => {
    if (user.role !== 'ACT-02') {
      throw new AppError(403, 'FORBIDDEN', 'Solo el encargado de laboratorio puede ver entregas pendientes');
    }

    if (!user.laboratoryId) {
      return [];
    }

    return loanRequestRepository.findPendingDeliveryByLab(user.laboratoryId);
  },

  getActive: async (user: ExpressUser) => {
    if (user.role !== 'ACT-02') {
      throw new AppError(403, 'FORBIDDEN', 'Solo el encargado de laboratorio puede ver préstamos activos');
    }

    if (!user.laboratoryId) {
      return [];
    }

    const loans = await loanRepository.findActiveByLab(user.laboratoryId);
    const now = new Date();

    return loans.map((loan) => ({
      ...loan,
      isOverdue: rulesEngine.isLoanOverdue(loan, now),
    }));
  },

};


