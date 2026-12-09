import { z } from 'zod';
import { EquipmentStatus } from '@prisma/client';

const emptyToUndefined = (val: unknown) => (val === '' ? undefined : val);

export const equipmentCreateSchema = z.object({
  codigoInstitucional: z.string().trim().min(1, 'Código institucional requerido'),
  name: z.string().trim().min(1, 'Nombre requerido'),
  brand: z.string().trim().min(1, 'Marca requerida'),
  model: z.string().trim().min(1, 'Modelo requerido'),
  category: z.string().trim().min(1, 'Categoría requerida'),
  description: z.string().optional(),
  status: z.enum(['Disponible', 'EnMantenimiento', 'DadoDeBaja']).optional(),
  statusReason: z.string().optional(),
  laboratoryId: z.number().int().positive('ID de laboratorio inválido'),
});

export const equipmentUpdateSchema = z.object({
  codigoInstitucional: z.string().trim().min(1, 'Código institucional inválido').optional(),
  name: z.string().trim().min(1, 'Nombre inválido').optional(),
  brand: z.string().trim().min(1, 'Marca inválida').optional(),
  model: z.string().trim().min(1, 'Modelo inválido').optional(),
  category: z.string().trim().min(1, 'Categoría inválida').optional(),
  description: z.string().optional(),
  laboratoryId: z.number().int().positive('ID de laboratorio inválido').optional(),
});

export const equipmentStatusSchema = z.object({
  status: z.enum(['Disponible', 'EnMantenimiento', 'DadoDeBaja']),
  statusReason: z.string().optional(),
});

export const equipmentQuerySchema = z.object({
  laboratoryId: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive('ID de laboratorio inválido').optional()
  ),
  category: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  status: z.preprocess(emptyToUndefined, z.nativeEnum(EquipmentStatus).optional()),
  search: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
});

export const equipmentIdParamSchema = z.object({
  id: z.coerce.number().int().positive('ID debe ser un número positivo'),
});
