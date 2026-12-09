import { Request, Response, NextFunction } from 'express';
import { labService } from '../services/labService';
import { validate } from '../middleware/validate';
import {
  labCreateSchema,
  labUpdateSchema,
  labToggleSchema,
  labIdParamSchema,
} from '../schemas/labSchemas';

export const labController = {
  list: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const labs = await labService.getAll();
      res.json(labs);
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const created = await labService.create(req.body);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  },

  update: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const updated = await labService.update(id, req.body);
      res.json(updated);
    } catch (error) {
      next(error);
    }
  },

  toggleActive: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const { activo } = req.body;
      const updated = await labService.toggleActive(id, activo);
      res.json(updated);
    } catch (error) {
      next(error);
    }
  },
};

export const labValidation = {
  create: validate(labCreateSchema, 'body'),
  update: validate(labUpdateSchema, 'body'),
  toggle: validate(labToggleSchema, 'body'),
  idParam: validate(labIdParamSchema, 'params'),
};

