import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Zod validation errors -> 400
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Datos de entrada inválidos',
      code: 'VALIDATION_ERROR',
      details: err.issues.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  // Prisma unique constraint (P2002) -> 409
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    res.status(409).json({
      error: 'Recurso duplicado',
      code: 'RECORD_DUPLICATE',
    });
    return;
  }

  // Prisma foreign key constraint (P2003) -> 400
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
    res.status(400).json({
      error: 'Referencia inválida',
      code: 'INVALID_REFERENCE',
    });
    return;
  }

  // Prisma record not found (P2025) -> 404
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    res.status(404).json({
      error: 'Registro no encontrado',
      code: 'RECORD_NOT_FOUND',
    });
    return;
  }

  // JWT Token errors -> 401
  if (err instanceof jwt.TokenExpiredError || err instanceof jwt.JsonWebTokenError) {
    res.status(401).json({
      error: 'Token inválido o expirado',
      code: 'INVALID_TOKEN',
    });
    return;
  }

  // Custom AppError
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  // Generic error -> 500
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Error interno del servidor',
    code: 'INTERNAL_ERROR',
  });
};
