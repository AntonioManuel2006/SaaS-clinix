import { withTenant } from '@/lib/db';

export const ServiciosService = {

  async listar(schema: string, userId: string, rol: string) {
    return withTenant(schema, userId, rol, async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM servicios WHERE activo = true ORDER BY nombre`
      );
      return rows;
    });
  },

  async crear(schema: string, data: {
    nombre: string; descripcion?: string; precio_base: number; duracion_min?: number;
  }, userId: string) {
    return withTenant(schema, userId, 'admin', async (client) => {
      const { rows } = await client.query(`
        INSERT INTO servicios (nombre, descripcion, precio_base, duracion_min)
        VALUES ($1,$2,$3,$4) RETURNING *
      `, [data.nombre, data.descripcion ?? null, data.precio_base, data.duracion_min ?? 30]);
      return rows[0];
    });
  },

  async actualizar(schema: string, id: string, data: Partial<{
    nombre: string; descripcion: string; precio_base: number; duracion_min: number; activo: boolean;
  }>) {
    return withTenant(schema, 'system', 'admin', async (client) => {
      const campos = Object.keys(data);
      if (!campos.length) return null;
      const sets = campos.map((k, i) => `${k} = $${i + 2}`).join(', ');
      const { rows } = await client.query(
        `UPDATE servicios SET ${sets} WHERE id = $1 RETURNING *`,
        [id, ...campos.map(k => (data as any)[k])]
      );
      return rows[0] ?? null;
    });
  },

  async eliminar(schema: string, id: string) {
    return withTenant(schema, 'system', 'admin', async (client) => {
      await client.query(`UPDATE servicios SET activo = false WHERE id = $1`, [id]);
    });
  },
};
