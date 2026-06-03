import { z } from 'zod';

export const HistorialCreateSchema = z.object({
  paciente_id:    z.string().uuid(),
  profesional_id: z.string().uuid(),
  cita_id:        z.string().uuid().optional(),
  motivo:         z.string().min(1).max(2000),
  diagnostico:    z.string().max(2000).optional(),
  tratamiento:    z.string().max(2000).optional(),
  observaciones:  z.string().max(2000).optional(),
});

export const HistorialUpdateSchema = HistorialCreateSchema.partial();

export type HistorialCreate = z.infer<typeof HistorialCreateSchema>;
