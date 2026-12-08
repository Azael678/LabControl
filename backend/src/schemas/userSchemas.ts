import { z } from 'zod';

export const userCreateSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Contraseña mínima 6 caracteres'),
  name: z.string().min(1, 'Nombre requerido'),
  roleId: z.number().int().positive('ID de rol inválido'),
  laboratoryId: z.number().int().positive().optional().nullable(),
  activo: z.boolean().optional(),
});

export const userUpdateSchema = z.object({
  email: z.string().email().optional(),
  name: z.string().min(1).optional(),
  roleId: z.number().int().positive().optional(),
  laboratoryId: z.number().int().positive().optional().nullable(),
  activo: z.boolean().optional(),
});

export const userStatusSchema = z.object({
  activo: z.boolean(),
});

export const userIdParamSchema = z.object({
  id: z.coerce.number().int().positive('ID debe ser un número positivo'),
});