import { loanRepository } from '../repositories/loanRepository';
import { incidentRepository } from '../repositories/incidentRepository';
import { AppError } from '../utils/AppError';
import { LoanStatus, Prisma } from '@prisma/client';

export interface StudentBlockStatus {
  isBlocked: boolean;
  reason: string | null;
  hasOverdueLoan: boolean;
  hasOpenIncident: boolean;
  overdueLoanDetails?: {
    equipmentCode: string;
    equipmentName: string;
  };
  openIncidentDetails?: {
    equipmentCode: string;
    equipmentName: string;
  };
}

export const rulesEngine = {
  /**
   * RN-01: Calcula dinámicamente si el estudiante tiene al menos una incidencia abierta
   * o algún préstamo en estado 'EnPrestamo' cuya fecha límite ya haya vencido
   * comparando con la fecha y hora actual.
   */
  getStudentBlockStatus: async (
    studentId: number,
    tx?: Prisma.TransactionClient
  ): Promise<StudentBlockStatus> => {
    const now = new Date();

    const [overdueLoan, openIncident] = await Promise.all([
      loanRepository.findOverdueByStudentId(studentId, now, tx),
      incidentRepository.findOpenByStudentId(studentId, tx),
    ]);

    const hasOverdueLoan = Boolean(overdueLoan);
    const hasOpenIncident = Boolean(openIncident);
    const isBlocked = hasOverdueLoan || hasOpenIncident;

    let reason: string | null = null;
    if (hasOverdueLoan && overdueLoan) {
      reason = `Bloqueado por préstamo vencido en el equipo ${overdueLoan.equipment.codigoInstitucional} (${overdueLoan.equipment.name})`;
    } else if (hasOpenIncident && openIncident) {
      reason = `Bloqueado por incidencia de daño abierta en el equipo ${openIncident.equipment.codigoInstitucional} (${openIncident.equipment.name})`;
    }

    return {
      isBlocked,
      reason,
      hasOverdueLoan,
      hasOpenIncident,
      overdueLoanDetails: overdueLoan
        ? {
            equipmentCode: overdueLoan.equipment.codigoInstitucional,
            equipmentName: overdueLoan.equipment.name,
          }
        : undefined,
      openIncidentDetails: openIncident
        ? {
            equipmentCode: openIncident.equipment.codigoInstitucional,
            equipmentName: openIncident.equipment.name,
          }
        : undefined,
    };
  },

  /**
   * Valida la regla RN-01 arrojando AppError 409 si el estudiante está bloqueado.
   */
  assertStudentNotBlocked: async (
    studentId: number,
    tx?: Prisma.TransactionClient
  ): Promise<void> => {
    const status = await rulesEngine.getStudentBlockStatus(studentId, tx);
    if (status.isBlocked) {
      throw new AppError(
        409,
        'STUDENT_BLOCKED',
        status.reason ?? 'El estudiante tiene préstamos vencidos o incidencias abiertas'
      );
    }
  },

  /**
   * RN-08: Cálculo dinámico de vencimiento de un préstamo en consulta.
   */
  isLoanOverdue: (loan: { status: LoanStatus; dueDate: Date }, now = new Date()): boolean => {
    return loan.status === 'EnPrestamo' && new Date(loan.dueDate).getTime() < now.getTime();
  },
};
