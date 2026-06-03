import { withTenant } from '@/lib/db';
import { encrypt, decrypt } from '@/lib/encrypt';
import type { PacienteCreate, PacienteUpdate } from '@/schemas/paciente.schema';

export const PacientesService = {

  async listar(schema: string, userId: string, rol: string, q?: string) {
    return withTenant(schema, userId, rol, async (client) => {
      const { rows } = await client.query(
        `SELECT id, nombre, apellidos, telefono, email, fecha_nacimiento,
                activo, created_at,
                CASE WHEN alergias_enc IS NOT NULL AND alergias_enc != '' THEN true ELSE false END as tiene_alergias
         FROM pacientes
         WHERE activo = true
           AND ($1::text IS NULL OR nombre || ' ' || apellidos ILIKE $1)
         ORDER BY apellidos, nombre`,
        [q ? `%${q}%` : null]
      );
      return rows;
    });
  },

  async obtener(schema: string, id: string, userId: string, rol: string) {
    return withTenant(schema, userId, rol, async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM pacientes WHERE id = $1`, [id]
      );
      if (!rows[0]) return null;
      const p = { ...rows[0] };
      if (['admin','medico','superadmin'].includes(rol)) {
        if (p.dni_enc)      p.dni      = decrypt(p.dni_enc);
        if (p.alergias_enc) p.alergias = decrypt(p.alergias_enc);
      }
      delete p.dni_enc;
      delete p.alergias_enc;
      return p;
    });
  },

  async crear(schema: string, data: PacienteCreate, creadorId: string) {
    return withTenant(schema, creadorId, 'admin', async (client) => {
      const { rows } = await client.query(`
        INSERT INTO pacientes
          (nombre, apellidos, fecha_nacimiento, sexo, dni_enc, telefono,
           email, direccion, alergias_enc, notas)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        RETURNING id, nombre, apellidos, email, telefono, created_at
      `, [
        data.nombre, data.apellidos, data.fecha_nacimiento ?? null,
        data.sexo ?? null,
        data.dni ? encrypt(data.dni) : null,
        data.telefono ?? null, data.email || null,
        data.direccion ?? null,
        data.alergias ? encrypt(data.alergias) : null,
        data.notas ?? null,
      ]);
      return rows[0];
    });
  },

  async actualizar(schema: string, id: string, data: PacienteUpdate, userId: string, rol: string) {
    return withTenant(schema, userId, rol, async (client) => {
      const update: Record<string, any> = {};
      if (data.nombre)                update.nombre        = data.nombre;
      if (data.apellidos)             update.apellidos     = data.apellidos;
      if (data.telefono !== undefined) update.telefono     = data.telefono;
      if (data.email !== undefined)    update.email        = data.email || null;
      if (data.dni)                   update.dni_enc       = encrypt(data.dni);
      if (data.alergias !== undefined) update.alergias_enc = data.alergias ? encrypt(data.alergias) : null;
      if (data.notas !== undefined)    update.notas        = data.notas;

      const campos = Object.keys(update);
      if (!campos.length) return null;
      const sets = campos.map((k, i) => `${k} = $${i + 2}`).join(', ');
      const { rows } = await client.query(
        `UPDATE pacientes SET ${sets}, updated_at = NOW() WHERE id = $1 RETURNING id`,
        [id, ...campos.map(k => update[k])]
      );
      return rows[0] ?? null;
    });
  },
};
