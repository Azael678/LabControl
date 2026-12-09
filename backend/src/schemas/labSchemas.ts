import { z } from 'zod';

export const labCreateSchema = z.object({
  name: z.string().trim().min(1, 'Nombre requerido'),
  activo: z.boolean().optional(),
});

export const labUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Nombre inválido').optional(),
  activo: z.boolean().optional(),
});

export const labToggleSchema = z.object({
  activo: z.boolean(),
});

export const labIdParamSchema = z.object({
  id: z.coerce.number().int().positive('ID debe ser un número positivo'),
});
