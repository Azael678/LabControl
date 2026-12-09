import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';

export const authController = {
  login: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);
      res.json(result);
    } catch (error: any) {
      if (error.message === 'Credenciales inválidas' || error.message === 'Cuenta inactiva o suspendida') {
        res.status(401).json({ error: error.message, code: 'AUTH_ERROR' });
        return;
      }
      next(error);
    }
  },

  me: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ error: 'No autenticado', code: 'MISSING_AUTH' });
        return;
      }
      const profile = await authService.getMe(userId);
      res.json(profile);
    } catch (error: any) {
      if (error.message === 'Usuario no encontrado') {
        res.status(404).json({ error: error.message, code: 'USER_NOT_FOUND' });
        return;
      }
      next(error);
    }
  },
};
