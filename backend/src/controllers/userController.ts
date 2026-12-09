import { Request, Response, NextFunction } from 'express';
import { userService } from '../services/userService';
import { validate } from '../middleware/validate';
import {
  userCreateSchema,
  userUpdateSchema,
  userStatusSchema,
  userIdParamSchema,
} from '../schemas/userSchemas';

export const userController = {
  list: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const users = await userService.getAll();
      res.json(users);
    } catch (error) {
      next(error);
    }
  },

  getTeachers: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const teachers = await userService.getTeachers();
      res.json(teachers);
    } catch (error) {
      next(error);
    }
  },

  getById: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const user = await userService.getById(id);
      res.json(user);
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const created = await userService.create(req.body);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  },

  update: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const updated = await userService.update(id, req.body);
      res.json(updated);
    } catch (error) {
      next(error);
    }
  },

  setActive: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const { activo } = req.body;
      const updated = await userService.setActive(id, activo);
      res.json(updated);
    } catch (error) {
      next(error);
    }
  },

  resetPassword: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const result = await userService.resetPassword(id);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
};

export const userValidation = {
  create: validate(userCreateSchema, 'body'),
  update: validate(userUpdateSchema, 'body'),
  setActive: validate(userStatusSchema, 'body'),
  idParam: validate(userIdParamSchema, 'params'),
};
