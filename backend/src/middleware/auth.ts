import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { ExpressUser } from '../types/express';

const JWT_SECRET = process.env.JWT_SECRET;

export interface AuthenticatedRequest extends Request {
  user?: ExpressUser;
}

export const MW_AUTH = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No autenticado', code: 'MISSING_TOKEN' });
      return;
    }

    const token = authHeader.split(' ')[1];

    if (!JWT_SECRET) {
      res.status(500).json({ error: 'Configuración de servidor inválida', code: 'SERVER_CONFIG_ERROR' });
      return;
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number; role: string; iat: number; exp: number };

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { role: true },
    });

    if (!user) {
      res.status(401).json({ error: 'Usuario no encontrado', code: 'USER_NOT_FOUND' });
      return;
    }

    if (!user.activo) {
      res.status(401).json({ error: 'Cuenta inactiva o suspendida', code: 'ACCOUNT_INACTIVE' });
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role.codigo,
      laboratoryId: user.laboratoryId ?? null,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Token expirado', code: 'TOKEN_EXPIRED' });
      return;
    }
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'Token inválido', code: 'INVALID_TOKEN' });
      return;
    }
    res.status(500).json({ error: 'Error interno de autenticación', code: 'AUTH_ERROR' });
  }
};