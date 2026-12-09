import { loanRequestRepository } from '../repositories/loanRequestRepository';
import { loanRepository } from '../repositories/loanRepository';
import { incidentRepository } from '../repositories/incidentRepository';
import { equipmentRepository } from '../repositories/equipmentRepository';
import { rulesEngine } from './rulesEngine';
import { AppError } from '../utils/AppError';
import { ExpressUser } from '../types/express';

export const dashboardService = {
  getStudentDashboard: async (user: ExpressUser) => {
    if (user.role !== 'ACT-04') {
      throw new AppError(403, 'FORBIDDEN', 'Acceso denegado');
    }

    const now = new Date();
    const [requests, activeLoans, overdueLoans, openIncidents, blockStatus] = await Promise.all([
      loanRequestRepository.findByStudentId(user.id),
      loanRepository.findActiveByStudentId(user.id),
      loanRepository.findOverdueListByStudentId(user.id, now),
      incidentRepository.findAllOpenByStudentId(user.id),
      rulesEngine.getStudentBlockStatus(user.id),
    ]);

    const activeWithOverdue = activeLoans.map((loan) => ({
      ...loan,
      isOverdue: rulesEngine.isLoanOverdue(loan, now),
    }));

    return {
      blockStatus,
      requests,
      activeLoans: activeWithOverdue,
      overdueLoans,
      openIncidents,
    };
  },

  getTeacherDashboard: async (user: ExpressUser) => {
    if (user.role !== 'ACT-03') {
      throw new AppError(403, 'FORBIDDEN', 'Acceso denegado');
    }

    const requests = await loanRequestRepository.findByTeacherId(user.id);
    return { requests };
  },

  getLabAssistantDashboard: async (user: ExpressUser) => {
    if (user.role !== 'ACT-02') {
      throw new AppError(403, 'FORBIDDEN', 'Acceso denegado');
    }

    if (!user.laboratoryId) {
      return {
        pendingDeliveryRequests: [],
        activeLoans: [],
      };
    }

    const now = new Date();
    const [pendingDeliveryRequests, activeLoans] = await Promise.all([
      loanRequestRepository.findPendingDeliveryByLab(user.laboratoryId),
      loanRepository.findActiveByLab(user.laboratoryId),
    ]);

    const activeWithOverdue = activeLoans.map((loan) => ({
      ...loan,
      isOverdue: rulesEngine.isLoanOverdue(loan, now),
    }));

    return {
      pendingDeliveryRequests,
      activeLoans: activeWithOverdue,
    };
  },

  getAdminDashboard: async (user: ExpressUser) => {
    if (user.role !== 'ACT-01') {
      throw new AppError(403, 'FORBIDDEN', 'Acceso denegado');
    }

    const now = new Date();
    const [equipmentGrouped, activeLoansCount, overdueLoansCount, openIncidentsCount] =
      await Promise.all([
        equipmentRepository.countByStatus(),
        loanRepository.findActiveCount(),
        loanRepository.findOverdueCount(now),
        incidentRepository.countOpen(),
      ]);

    const equipmentStatusCounts: Record<string, number> = {};
    equipmentGrouped.forEach((item) => {
      equipmentStatusCounts[item.status] = item._count._all;
    });

    return {
      equipmentStatusCounts,
      activeLoansCount,
      overdueLoansCount,
      openIncidentsCount,
    };
  },
};
