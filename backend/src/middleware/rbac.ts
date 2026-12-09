import { Response, NextFunction } from 'express';
import { hasAnyPermission, Permission } from '../utils/permissions';
import { AuthenticatedRequest } from './auth';

export const MW_RBAC = (permisosRequeridos: Permission[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'No autenticado', code: 'MISSING_AUTH' });
      return;
    }

    const tienePermiso = hasAnyPermission(req.user.role, permisosRequeridos);

    if (!tienePermiso) {
      res.status(403).json({ error: 'No tiene permiso para esta acción', code: 'FORBIDDEN' });
      return;
    }

    next();
  };
};
