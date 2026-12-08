import { Request, Response } from 'express';
import { loginSchema } from '../schemas/authSchemas';
import { authService } from '../services/authService';

export const authController = {
  login: async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const result = await authService.login(email, password);
      res.json(result);
    } catch (error: any) {
      if (error.message === 'Credenciales inválidas' || error.message === 'Cuenta inactiva o suspendida') {
        res.status(401).json({ error: error.message, code: 'AUTH_ERROR' });
        return;
      }
      res.status(500).json({ error: 'Error interno', code: 'SERVER_ERROR' });
    }
  },

  me: async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.id;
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
      res.status(500).json({ error: 'Error interno', code: 'SERVER_ERROR' });
    }
  },
};