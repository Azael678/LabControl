import { z } from 'zod';

export const createRequestSchema = z.object({
  equipmentId: z.number().int().positive('ID de equipo inválido'),
  teacherId: z.number().int().positive('ID de docente inválido'),
  dueDate: z.string().datetime('Fecha de devolución inválida (ISO 8601)').or(
    z.coerce.date()
  ).transform((val) => (typeof val === 'string' ? new Date(val) : val)),
  reason: z.string().trim().min(1, 'El motivo es requerido'),
}).refine((data) => new Date(data.dueDate).getTime() > Date.now(), {
  message: 'La fecha de devolución debe ser en el futuro',
  path: ['dueDate'],
});

export const rejectRequestSchema = z.object({
  reason: z.string().trim().min(1, 'El motivo de rechazo es obligatorio'),
});

export const requestIdParamSchema = z.object({
  id: z.coerce.number().int().positive('ID debe ser un número positivo'),
});

export const deliverLoanSchema = z.object({
  notes: z.string().trim().min(1, 'Las notas de entrega son requeridas'),
});

export const returnLoanSchema = z.object({
  notes: z.string().trim().optional(),
  hasDamage: z.boolean().optional().default(false),
  damageDescription: z.string().trim().optional(),
}).refine(
  (data) => !data.hasDamage || (data.damageDescription && data.damageDescription.length > 0),
  {
    message: 'La descripción del daño es requerida cuando se reporta daño',
    path: ['damageDescription'],
  }
);

export const cancelByAssistantSchema = z.object({});
