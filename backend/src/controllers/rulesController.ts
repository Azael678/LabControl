import { Request, Response, NextFunction } from 'express';
import { rulesService } from '../services/rulesService';

export const rulesController = {
  blockStatus: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const result = await rulesService.getBlockStatus(user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
};
