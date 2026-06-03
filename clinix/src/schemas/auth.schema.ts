import { z } from 'zod';

export const LoginSchema = z.object({
  email:    z.string().email().toLowerCase().trim(),
  password: z.string().min(8).max(128),
});

export const RegisterSchema = z.object({
  nombre_clinica: z.string().min(2).max(200).trim(),
  email:          z.string().email().toLowerCase().trim(),
  password:       z.string().min(8).max(128)
    .regex(/[A-Z]/, 'Debe tener al menos una mayúscula')
    .regex(/[0-9]/, 'Debe tener al menos un número'),
  plan: z.enum(['trial','basico','pro']).default('trial'),
});

export type LoginInput    = z.infer<typeof LoginSchema>;
export type RegisterInput = z.infer<typeof RegisterSchema>;
