import { Request, Response, NextFunction } from 'express';
import { incidentService } from '../services/incidentService';
import { validate } from '../middleware/validate';
import {
  resolveIncidentSchema,
  incidentIdParamSchema,
} from '../schemas/incidentSchemas';

export const incidentController = {
  list: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const incidents = await incidentService.list(user);
      res.json(incidents);
    } catch (error) {
      next(error);
    }
  },

  resolve: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const incidentId = Number(req.params.id);
      const user = req.user!;
      const result = await incidentService.resolve(incidentId, req.body, user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
};

export const incidentValidation = {
  resolve: validate(resolveIncidentSchema, 'body'),
  idParam: validate(incidentIdParamSchema, 'params'),
};
