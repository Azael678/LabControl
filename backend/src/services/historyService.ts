import { loanRequestRepository } from '../repositories/loanRequestRepository';
import { loanRepository } from '../repositories/loanRepository';
import { incidentRepository } from '../repositories/incidentRepository';
import { equipmentRepository } from '../repositories/equipmentRepository';
import { rulesEngine } from './rulesEngine';
import { AppError } from '../utils/AppError';
import { ExpressUser } from '../types/express';

export const historyService = {
  getEquipmentHistory: async (equipmentId: number, user: ExpressUser) => {
    if (user.role !== 'ACT-01' && user.role !== 'ACT-02') {
      throw new AppError(403, 'FORBIDDEN', 'No tiene permiso para consultar el historial de equipos');
    }

    const equipment = await equipmentRepository.findById(equipmentId);
    if (!equipment) {
      throw new AppError(404, 'EQUIPMENT_NOT_FOUND', 'Equipo no encontrado');
    }

    if (user.role === 'ACT-02') {
      if (!user.laboratoryId || equipment.laboratoryId !== user.laboratoryId) {
        throw new AppError(403, 'FORBIDDEN', 'El equipo no pertenece a su laboratorio asignado');
      }
    }

    const [requests, loans, incidents] = await Promise.all([
      loanRequestRepository.findByEquipmentId(equipmentId),
      loanRepository.findByEquipmentId(equipmentId),
      incidentRepository.findByEquipmentId(equipmentId),
    ]);

    return {
      equipment,
      requests,
      loans,
      incidents,
    };
  },

  getStudentHistory: async (studentId: number, user: ExpressUser) => {
    if (user.role === 'ACT-04' && user.id !== studentId) {
      throw new AppError(403, 'FORBIDDEN', 'No tiene permiso para consultar el historial de otro estudiante');
    }

    if (user.role !== 'ACT-01' && user.role !== 'ACT-04') {
      throw new AppError(403, 'FORBIDDEN', 'Acceso denegado');
    }

    const now = new Date();
    const [requests, loans, incidents] = await Promise.all([
      loanRequestRepository.findByStudentId(studentId),
      loanRepository.findAllByStudentId(studentId),
      incidentRepository.findByStudent(studentId),
    ]);

    const loansWithOverdue = loans.map((loan) => ({
      ...loan,
      isOverdue: rulesEngine.isLoanOverdue(loan, now),
    }));

    return {
      studentId,
      requests,
      loans: loansWithOverdue,
      incidents,
    };
  },
};

