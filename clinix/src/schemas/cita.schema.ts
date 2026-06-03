import { z } from 'zod';

export const CitaCreateSchema = z.object({
  paciente_id:    z.string().uuid(),
  profesional_id: z.string().uuid(),
  servicio_id:    z.string().uuid().optional(),
  fecha_hora:     z.string().datetime(),
  duracion_min:   z.number().int().min(5).max(480).default(30),
  sala:           z.string().max(100).optional(),
  notas:          z.string().max(1000).optional(),
});

export const CitaUpdateSchema = CitaCreateSchema.partial().extend({
  estado: z.enum(['pendiente','confirmada','sala_espera','completada','cancelada','no_show']).optional(),
  cancelada_motivo: z.string().max(500).optional(),
});

export type CitaCreate = z.infer<typeof CitaCreateSchema>;
export type CitaUpdate = z.infer<typeof CitaUpdateSchema>;
