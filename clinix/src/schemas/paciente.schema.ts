import { z } from 'zod';

export const PacienteCreateSchema = z.object({
  nombre:           z.string().min(1).max(100).trim(),
  apellidos:        z.string().min(1).max(100).trim(),
  fecha_nacimiento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sexo:             z.enum(['M','F','O']).optional(),
  dni:              z.string().max(20).optional(),
  telefono:         z.string().regex(/^[+\d\s\-()]{7,20}$/).optional(),
  email:            z.string().email().optional().or(z.literal('')),
  direccion:        z.string().max(300).optional(),
  alergias:         z.string().max(500).optional(),
  notas:            z.string().max(2000).optional(),
});

export const PacienteUpdateSchema = PacienteCreateSchema.partial();

export type PacienteCreate = z.infer<typeof PacienteCreateSchema>;
export type PacienteUpdate = z.infer<typeof PacienteUpdateSchema>;
