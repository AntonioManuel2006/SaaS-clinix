import { withTenant } from '@/lib/db';
import { encrypt, decrypt } from '@/lib/encrypt';
import type { HistorialCreate } from '@/schemas/historial.schema';

export const HistorialesService = {

  async listarPorPaciente(schema: string, pacienteId: string, userId: string, rol: string) {
    return withTenant(schema, userId, rol, async (client) => {
      const { rows } = await client.query(
        `SELECT h.*, pr.nombre AS profesional_nombre
         FROM historiales h
         JOIN profesionales pr ON pr.id = h.profesional_id
         WHERE h.paciente_id = $1
         ORDER BY h.fecha DESC`,
        [pacienteId]
      );
      return rows.map(h => ({
        ...h,
        motivo:      decrypt(h.motivo_enc),
        diagnostico: h.diagnostico_enc ? decrypt(h.diagnostico_enc) : null,
        tratamiento: h.tratamiento_enc ? decrypt(h.tratamiento_enc) : null,
        motivo_enc: undefined, diagnostico_enc: undefined, tratamiento_enc: undefined,
      }));
    });
  },

  async crear(schema: string, data: HistorialCreate, userId: string) {
    return withTenant(schema, userId, 'medico', async (client) => {
      const { rows } = await client.query(`
        INSERT INTO historiales
          (paciente_id, profesional_id, cita_id, motivo_enc, diagnostico_enc, tratamiento_enc, observaciones)
        VALUES ($1,$2,$3,$4,$5,$6,$7)
        RETURNING id, fecha
      `, [
        data.paciente_id, data.profesional_id, data.cita_id ?? null,
        encrypt(data.motivo),
        data.diagnostico ? encrypt(data.diagnostico) : null,
        data.tratamiento ? encrypt(data.tratamiento) : null,
        data.observaciones ?? null,
      ]);
      return rows[0];
    });
  },
};
