import { withTenant } from '@/lib/db';
import type { CitaCreate, CitaUpdate } from '@/schemas/cita.schema';

export const CitasService = {

  async listar(schema: string, userId: string, rol: string, filtros: {
    desde?: Date; hasta?: Date; profesionalId?: string;
  }) {
    return withTenant(schema, userId, rol, async (client) => {
      const conditions = ['1=1'];
      const params: any[] = [];
      let i = 1;

      if (filtros.desde)        { conditions.push(`c.fecha_hora >= $${i++}`); params.push(filtros.desde); }
      if (filtros.hasta)        { conditions.push(`c.fecha_hora <= $${i++}`); params.push(filtros.hasta); }
      if (filtros.profesionalId){ conditions.push(`c.profesional_id = $${i++}`); params.push(filtros.profesionalId); }

      const { rows } = await client.query(`
        SELECT
          c.*,
          p.nombre || ' ' || p.apellidos AS paciente_nombre,
          p.telefono AS paciente_telefono,
          pr.nombre AS profesional_nombre,
          s.nombre  AS servicio_nombre
        FROM citas c
        JOIN pacientes     p  ON p.id  = c.paciente_id
        JOIN profesionales pr ON pr.id = c.profesional_id
        LEFT JOIN servicios s  ON s.id  = c.servicio_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY c.fecha_hora ASC
      `, params);

      return rows;
    });
  },

  async crear(schema: string, data: CitaCreate, creadorId: string) {
    return withTenant(schema, creadorId, 'admin', async (client) => {
      const { rows } = await client.query(`
        INSERT INTO citas
          (paciente_id, profesional_id, servicio_id, fecha_hora, duracion_min, sala, notas)
        VALUES ($1,$2,$3,$4,$5,$6,$7)
        RETURNING *
      `, [
        data.paciente_id, data.profesional_id, data.servicio_id ?? null,
        data.fecha_hora, data.duracion_min ?? 30,
        data.sala ?? null, data.notas ?? null,
      ]);
      return rows[0];
    });
  },

  async actualizar(schema: string, id: string, data: CitaUpdate) {
    return withTenant(schema, 'system', 'admin', async (client) => {
      const campos = Object.keys(data).filter(k => k !== 'id');
      if (campos.length === 0) return null;
      const sets = campos.map((k, i) => `${k} = $${i + 2}`).join(', ');
      const vals = campos.map(k => (data as any)[k]);
      const { rows } = await client.query(
        `UPDATE citas SET ${sets}, updated_at = NOW() WHERE id = $1 RETURNING *`,
        [id, ...vals]
      );
      return rows[0] ?? null;
    });
  },

  async cancelar(schema: string, id: string) {
    return withTenant(schema, 'system', 'admin', async (client) => {
      await client.query(
        `UPDATE citas SET estado = 'cancelada', updated_at = NOW() WHERE id = $1`,
        [id]
      );
    });
  },

  async getCitasConRecordatorioPendiente(schema: string) {
    return withTenant(schema, 'system', 'admin', async (client) => {
      const { rows } = await client.query(`
        SELECT c.*, p.nombre || ' ' || p.apellidos AS paciente_nombre,
               p.telefono, p.email
        FROM citas c
        JOIN pacientes p ON p.id = c.paciente_id
        WHERE c.estado NOT IN ('cancelada','completada','no_show')
          AND (
            (c.recordatorio_24h = false AND c.fecha_hora BETWEEN NOW() + INTERVAL '23h' AND NOW() + INTERVAL '25h')
            OR
            (c.recordatorio_2h  = false AND c.fecha_hora BETWEEN NOW() + INTERVAL '1h45m' AND NOW() + INTERVAL '2h15m')
          )
      `);
      return rows;
    });
  },
};
