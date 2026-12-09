import { loanRequestRepository } from '../repositories/loanRequestRepository';
import { loanRepository } from '../repositories/loanRepository';
import { equipmentRepository } from '../repositories/equipmentRepository';
import { userRepository } from '../repositories/userRepository';
import { rulesEngine } from './rulesEngine';
import { AppError } from '../utils/AppError';
import { ExpressUser } from '../types/express';

export const loanRequestService = {
  create: async (
    studentId: number,
    data: {
      equipmentId: number;
      teacherId: number;
      dueDate: Date;
      reason: string;
    }
  ) => {
    // 1. Validar bloqueo RN-01
    await rulesEngine.assertStudentNotBlocked(studentId);

    // 2. Validar que el equipo exista y esté Disponible (RN-02)
    const equipment = await equipmentRepository.findById(data.equipmentId);
    if (!equipment) {
      throw new AppError(404, 'EQUIPMENT_NOT_FOUND', 'Equipo no encontrado');
    }
    if (equipment.status !== 'Disponible') {
      throw new AppError(409, 'EQUIPMENT_NOT_AVAILABLE', 'El equipo no se encuentra disponible');
    }

    // 3. Validar que el docente exista, esté activo y sea ACT-03
    const teacher = await userRepository.findById(data.teacherId);
    if (!teacher || !teacher.activo || teacher.role.codigo !== 'ACT-03') {
      throw new AppError(400, 'INVALID_TEACHER', 'El docente seleccionado no es válido o está inactivo');
    }

    // 4. Crear la solicitud en estado Pendiente
    return loanRequestRepository.create({
      equipmentId: data.equipmentId,
      studentId,
      teacherId: data.teacherId,
      dueDate: data.dueDate,
      reason: data.reason,
    });
  },

  list: async (user: ExpressUser) => {
    if (user.role === 'ACT-01') {
      return loanRequestRepository.findAll();
    }
    if (user.role === 'ACT-04') {
      return loanRequestRepository.findByStudentId(user.id);
    }
    if (user.role === 'ACT-03') {
      return loanRequestRepository.findByTeacherId(user.id);
    }
    if (user.role === 'ACT-02') {
      if (!user.laboratoryId) return [];
      return loanRequestRepository.findAll({
        status: 'Aprobada',
        laboratoryId: user.laboratoryId,
      });
    }
    return [];
  },

  cancel: async (requestId: number, user: ExpressUser) => {
    const request = await loanRequestRepository.findById(requestId);
    if (!request) {
      throw new AppError(404, 'REQUEST_NOT_FOUND', 'Solicitud no encontrada');
    }

    if (user.role === 'ACT-04' && request.studentId !== user.id) {
      throw new AppError(403, 'FORBIDDEN', 'No tiene permiso para cancelar la solicitud de otro usuario');
    }

    if (request.status === 'Pendiente') {
      return loanRequestRepository.updateStatus(requestId, 'Cancelada', { cancelledBy: user.id });
    }

    if (request.status === 'Aprobada') {
      const loan = await loanRepository.findByRequestId(request.id);
      if (!loan || loan.status !== 'Reservado') {
        throw new AppError(
          409,
          'CANNOT_CANCEL',
          'No se puede cancelar: el equipo ya fue entregado o el préstamo no está en reserva'
        );
      }

      return loanRequestRepository.cancelApprovedTransaction(
        request.id,
        loan.id,
        request.equipmentId,
        user.id
      );
    }

    throw new AppError(
      409,
      'INVALID_REQUEST_STATUS',
      'La solicitud ya se encuentra cerrada, rechazada o cancelada'
    );
  },

  approve: async (requestId: number, user: ExpressUser) => {
    if (user.role !== 'ACT-03') {
      throw new AppError(403, 'FORBIDDEN', 'Solo los docentes pueden aprobar solicitudes');
    }
    return loanRequestRepository.approveWithLockTransaction(requestId, user.id);
  },

  reject: async (requestId: number, reason: string, user: ExpressUser) => {
    if (user.role !== 'ACT-03') {
      throw new AppError(403, 'FORBIDDEN', 'Solo los docentes pueden rechazar solicitudes');
    }

    const request = await loanRequestRepository.findById(requestId);
    if (!request) {
      throw new AppError(404, 'REQUEST_NOT_FOUND', 'Solicitud no encontrada');
    }

    if (request.teacherId !== user.id) {
      throw new AppError(403, 'FORBIDDEN', 'No tiene permiso para rechazar esta solicitud: no es el docente asignado');
    }

    if (request.status !== 'Pendiente') {
      throw new AppError(409, 'REQUEST_ALREADY_PROCESSED', 'La solicitud ya fue atendida previamente');
    }

    return loanRequestRepository.updateStatus(requestId, 'Rechazada', {
      rejectionReason: reason,
    });
  },
};
