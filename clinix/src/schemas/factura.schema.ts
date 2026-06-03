import { z } from 'zod';

export const FacturaCreateSchema = z.object({
  paciente_id:    z.string().uuid(),
  cita_id:        z.string().uuid().optional(),
  profesional_id: z.string().uuid().optional(),
  lineas: z.array(z.object({
    descripcion: z.string().min(1).max(200),
    precio_unit: z.number().positive(),
    cantidad:    z.number().int().min(1).default(1),
    servicio_id: z.string().uuid().optional(),
  })).min(1),
  metodo_pago: z.enum(['tarjeta','efectivo','transferencia','seguro']).optional(),
  notas:       z.string().max(1000).optional(),
});

export const FacturaUpdateSchema = z.object({
  estado:      z.enum(['borrador','emitida','cobrada','anulada']).optional(),
  metodo_pago: z.enum(['tarjeta','efectivo','transferencia','seguro']).optional(),
  notas:       z.string().max(1000).optional(),
});

export type FacturaCreate = z.infer<typeof FacturaCreateSchema>;
export type FacturaUpdate = z.infer<typeof FacturaUpdateSchema>;
