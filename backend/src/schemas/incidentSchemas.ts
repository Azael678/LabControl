import { z } from 'zod';

export const resolveIncidentSchema = z.object({
  resolutionNotes: z.string().trim().min(1, 'Las notas de resolución son requeridas'),
  newEquipmentStatus: z.enum(['Disponible', 'EnMantenimiento', 'DadoDeBaja']),
});

export const incidentIdParamSchema = z.object({
  id: z.coerce.number().int().positive('ID debe ser un número positivo'),
});
