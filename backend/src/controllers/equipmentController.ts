import { Request, Response } from 'express';
import {
  equipmentCreateSchema,
  equipmentUpdateSchema,
  equipmentStatusSchema,
  equipmentIdParamSchema,
} from '../schemas/equipmentSchemas';
import { validate } from '../middleware/validate';
import { equipmentService } from '../services/equipmentService';
import { AppError } from '../utils/AppError';

export const equipmentController = {
  list: async (req: Request, res: Response): Promise<void> => {
    const { laboratoryId, category, status, search } = req.query as any;
    const equipments = await equipmentService.getAll({
      laboratoryId: laboratoryId ? Number(laboratoryId) : undefined,
      category,
      status,
      search,
    });
    res.json(equipments);
  },

  getById: async (req: Request, res: Response): Promise<void> => {
    const { id } = equipmentIdParamSchema.parse(req.params);
    const equipment = await equipmentService.getById(id);
    res.json(equipment);
  },

  create: async (req: Request, res: Response): Promise<void> => {
    const data = equipmentCreateSchema.parse(req.body);
    const userId = (req as any).user?.id;
    if (!userId) {
      res.status(401).json({ error: 'No autenticado', code: 'MISSING_AUTH' });
      return;
    }
    const result = await equipmentService.create({ ...data, createdBy: userId });
    res.status(201).json(result);
  },

  update: async (req: Request, res: Response): Promise<void> => {
    const { id } = equipmentIdParamSchema.parse(req.params);
    const data = equipmentUpdateSchema.parse(req.body);
    const result = await equipmentService.update(id, data);
    res.json(result);
  },

  changeStatus: async (req: Request, res: Response): Promise<void> => {
    const { id } = equipmentIdParamSchema.parse(req.params);
    const { status, statusReason } = equipmentStatusSchema.parse(req.body);
    const result = await equipmentService.changeStatus(id, status, statusReason);
    res.json(result);
  },
};

export const equipmentValidation = {
  create: validate(equipmentCreateSchema, 'body'),
  update: validate(equipmentUpdateSchema, 'body'),
  changeStatus: validate(equipmentStatusSchema, 'body'),
  idParam: validate(equipmentIdParamSchema, 'params'),
};