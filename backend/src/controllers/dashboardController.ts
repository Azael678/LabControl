import { Request, Response, NextFunction } from 'express';
import { dashboardService } from '../services/dashboardService';

export const dashboardController = {
  student: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const result = await dashboardService.getStudentDashboard(user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  teacher: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const result = await dashboardService.getTeacherDashboard(user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  labAssistant: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const result = await dashboardService.getLabAssistantDashboard(user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  admin: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const result = await dashboardService.getAdminDashboard(user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
};
