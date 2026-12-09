import { Request, Response, NextFunction } from 'express';
import { EquipmentStatus } from '@prisma/client';
import {
  equipmentCreateSchema,
  equipmentUpdateSchema,
  equipmentStatusSchema,
  equipmentQuerySchema,
  equipmentIdParamSchema,
} from '../schemas/equipmentSchemas';
import { validate } from '../middleware/validate';
import { equipmentService } from '../services/equipmentService';

export const equipmentController = {
  list: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { laboratoryId, category, status, search } = req.query as {
        laboratoryId?: string;
        category?: string;
        status?: EquipmentStatus;
        search?: string;
      };
      const equipments = await equipmentService.getAll(
        {
          laboratoryId: laboratoryId ? Number(laboratoryId) : undefined,
          category: category || undefined,
          status: status || undefined,
          search: search || undefined,
        },
        req.user
      );
      res.json(equipments);
    } catch (error) {
      next(error);
    }
  },

  getById: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const equipment = await equipmentService.getById(id, req.user);
      res.json(equipment);
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'No autenticado', code: 'MISSING_AUTH' });
        return;
      }
      const result = await equipmentService.create({ ...req.body, createdBy: userId });
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  },

  update: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const result = await equipmentService.update(id, req.body);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  changeStatus: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const { status, statusReason } = req.body;
      const result = await equipmentService.changeStatus(id, status, statusReason);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
};

export const equipmentValidation = {
  query: validate(equipmentQuerySchema, 'query'),
  create: validate(equipmentCreateSchema, 'body'),
  update: validate(equipmentUpdateSchema, 'body'),
  changeStatus: validate(equipmentStatusSchema, 'body'),
  idParam: validate(equipmentIdParamSchema, 'params'),
};

