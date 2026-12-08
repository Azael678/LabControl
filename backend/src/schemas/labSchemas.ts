import { z } from 'zod';

export const labCreateSchema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  activo: z.boolean().optional(),
});

export const labUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  activo: z.boolean().optional(),
});

export const labIdParamSchema = z.object({
  id: z.coerce.number().int().positive('ID debe ser un número positivo'),
});