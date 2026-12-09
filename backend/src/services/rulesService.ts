import { rulesEngine } from './rulesEngine';
import { AppError } from '../utils/AppError';
import { ExpressUser } from '../types/express';

export const rulesService = {
  getBlockStatus: async (user: ExpressUser) => {
    if (user.role !== 'ACT-04') {
      throw new AppError(403, 'FORBIDDEN', 'Solo los estudiantes pueden consultar su estado de bloqueo');
    }
    return rulesEngine.getStudentBlockStatus(user.id);
  },
};
