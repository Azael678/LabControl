import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('El correo debe ser válido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive('ID debe ser un número positivo'),
});