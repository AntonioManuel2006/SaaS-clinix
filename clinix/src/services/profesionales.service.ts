import { withTenant } from '@/lib/db';

export const ProfesionalesService = {

  async listar(schema: string, userId: string, rol: string) {
    return withTenant(schema, userId, rol, async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM profesionales WHERE activo = true ORDER BY nombre`
      );
      return rows;
    });
  },

  async crear(schema: string, data: {
    user_id: string; nombre: string; especialidad?: string; color?: string;
  }, userId: string) {
    return withTenant(schema, userId, 'admin', async (client) => {
      const { rows } = await client.query(`
        INSERT INTO profesionales (user_id, nombre, especialidad, color)
        VALUES ($1,$2,$3,$4) RETURNING *
      `, [data.user_id, data.nombre, data.especialidad ?? null, data.color ?? '#0DA896']);
      return rows[0];
    });
  },

  async actualizar(schema: string, id: string, data: Partial<{
    nombre: string; especialidad: string; color: string; activo: boolean;
  }>) {
    return withTenant(schema, 'system', 'admin', async (client) => {
      const campos = Object.keys(data);
      if (!campos.length) return null;
      const sets = campos.map((k, i) => `${k} = $${i + 2}`).join(', ');
      const { rows } = await client.query(
        `UPDATE profesionales SET ${sets} WHERE id = $1 RETURNING *`,
        [id, ...campos.map(k => (data as any)[k])]
      );
      return rows[0] ?? null;
    });
  },
};
