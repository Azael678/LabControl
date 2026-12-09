import { Request, Response, NextFunction } from 'express';
import { historyService } from '../services/historyService';
import { validate } from '../middleware/validate';
import { idParamSchema } from '../schemas/authSchemas';

export const historyController = {
  equipment: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const equipmentId = Number(req.params.id);
      const user = req.user!;
      const result = await historyService.getEquipmentHistory(equipmentId, user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  student: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const studentId = Number(req.params.id);
      const user = req.user!;
      const result = await historyService.getStudentHistory(studentId, user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
};

export const historyValidation = {
  idParam: validate(idParamSchema, 'params'),
};
