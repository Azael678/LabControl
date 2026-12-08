import { z } from 'zod';
import { EquipmentStatus } from '@prisma/client';

export const equipmentCreateSchema = z.object({
  codigoInstitucional: z.string().min(1, 'Código institucional requerido'),
  name: z.string().min(1, 'Nombre requerido'),
  brand: z.string().min(1, 'Marca requerida'),
  model: z.string().min(1, 'Modelo requerido'),
  category: z.string().min(1, 'Categoría requerida'),
  description: z.string().optional(),
  status: z.nativeEnum(EquipmentStatus).optional(),
  statusReason: z.string().optional(),
  laboratoryId: z.number().int().positive('ID de laboratorio inválido'),
});

export const equipmentUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  brand: z.string().min(1).optional(),
  model: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
  description: z.string().optional(),
  status: z.nativeEnum(EquipmentStatus).optional(),
  statusReason: z.string().optional(),
  laboratoryId: z.number().int().positive().optional(),
});

export const equipmentStatusSchema = z.object({
  status: z.nativeEnum(EquipmentStatus),
  statusReason: z.string().optional(),
});

export const equipmentIdParamSchema = z.object({
  id: z.coerce.number().int().positive('ID debe ser un número positivo'),
});