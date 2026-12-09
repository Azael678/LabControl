import { Request, Response, NextFunction } from 'express';
import { loanRequestService } from '../services/loanRequestService';
import { loanService } from '../services/loanService';
import { validate } from '../middleware/validate';
import {
  createRequestSchema,
  rejectRequestSchema,
  requestIdParamSchema,
  deliverLoanSchema,
  returnLoanSchema,
  cancelByAssistantSchema,
} from '../schemas/loanSchemas';

export const loanController = {
  create: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'No autenticado', code: 'MISSING_AUTH' });
        return;
      }
      const created = await loanRequestService.create(userId, req.body);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  },

  list: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const requests = await loanRequestService.list(user);
      res.json(requests);
    } catch (error) {
      next(error);
    }
  },

  cancel: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const requestId = Number(req.params.id);
      const user = req.user!;
      const cancelled = await loanRequestService.cancel(requestId, user);
      res.json(cancelled);
    } catch (error) {
      next(error);
    }
  },

  approve: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const requestId = Number(req.params.id);
      const user = req.user!;
      const result = await loanRequestService.approve(requestId, user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  reject: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const requestId = Number(req.params.id);
      const { reason } = req.body;
      const user = req.user!;
      const result = await loanRequestService.reject(requestId, reason, user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  deliver: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const loanId = Number(req.params.id);
      const user = req.user!;
      const result = await loanService.deliver(loanId, user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  returnLoan: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const loanId = Number(req.params.id);
      const user = req.user!;
      const result = await loanService.returnLoan(loanId, user, req.body);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  cancelByAssistant: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const requestId = Number(req.params.id);
      const user = req.user!;
      const result = await loanService.cancelByAssistant(requestId, user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  pendingDelivery: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const result = await loanService.getPendingDelivery(user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  active: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user!;
      const result = await loanService.getActive(user);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
};

export const loanValidation = {
  create: validate(createRequestSchema, 'body'),
  reject: validate(rejectRequestSchema, 'body'),
  idParam: validate(requestIdParamSchema, 'params'),
  deliver: validate(deliverLoanSchema, 'body'),
  return: validate(returnLoanSchema, 'body'),
  cancelByAssistant: validate(cancelByAssistantSchema, 'body'),
};
