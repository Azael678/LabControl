import { Request, Response, NextFunction } from 'express';
import { hasPermission } from '../utils/permissions';
import { AuthenticatedRequest } from './auth';

export const MW_RBAC = (permisosRequeridos: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'No autenticado', code: 'MISSING_AUTH' });
      return;
    }

    const tienePermiso = hasPermission(req.user.role, permisosRequeridos as any);

    if (!tienePermiso) {
      res.status(403).json({ error: 'No tiene permiso para esta acción', code: 'FORBIDDEN' });
      return;
    }

    next();
  };
};