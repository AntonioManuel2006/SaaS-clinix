import { withTenant } from '@/lib/db';
import type { FacturaCreate, FacturaUpdate } from '@/schemas/factura.schema';

function generarNumero(anyo: number, seq: number): string {
  return `F-${anyo}-${String(seq).padStart(4, '0')}`;
}

export const FacturasService = {

  async listar(schema: string, userId: string, rol: string, filtros: {
    estado?: string; pacienteId?: string;
  } = {}) {
    return withTenant(schema, userId, rol, async (client) => {
      const conditions = ['1=1'];
      const params: any[] = [];
      let i = 1;
      if (filtros.estado)     { conditions.push(`f.estado = $${i++}`);       params.push(filtros.estado); }
      if (filtros.pacienteId) { conditions.push(`f.paciente_id = $${i++}`);  params.push(filtros.pacienteId); }

      const { rows } = await client.query(`
        SELECT f.*, p.nombre || ' ' || p.apellidos AS paciente_nombre
        FROM facturas f
        JOIN pacientes p ON p.id = f.paciente_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY f.created_at DESC
      `, params);
      return rows;
    });
  },

  async obtener(schema: string, id: string, userId: string, rol: string) {
    return withTenant(schema, userId, rol, async (client) => {
      const { rows: [factura] } = await client.query(
        `SELECT f.*, p.nombre || ' ' || p.apellidos AS paciente_nombre
         FROM facturas f JOIN pacientes p ON p.id = f.paciente_id
         WHERE f.id = $1`, [id]
      );
      if (!factura) return null;
      const { rows: lineas } = await client.query(
        `SELECT * FROM lineas_factura WHERE factura_id = $1`, [id]
      );
      return { ...factura, lineas };
    });
  },

  async crear(schema: string, data: FacturaCreate, creadorId: string) {
    return withTenant(schema, creadorId, 'admin', async (client) => {
      const anyo = new Date().getFullYear();
      const { rows: [{ count }] } = await client.query(
        `SELECT COUNT(*) FROM facturas WHERE EXTRACT(YEAR FROM created_at) = $1`, [anyo]
      );
      const numero = generarNumero(anyo, parseInt(count) + 1);

      const subtotal = data.lineas.reduce((s, l) => s + l.precio_unit * l.cantidad, 0);
      const total    = subtotal;

      const { rows: [factura] } = await client.query(`
        INSERT INTO facturas (numero, paciente_id, cita_id, profesional_id, subtotal, total, metodo_pago, notas)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
        RETURNING *
      `, [
        numero, data.paciente_id, data.cita_id ?? null, data.profesional_id ?? null,
        subtotal, total, data.metodo_pago ?? null, data.notas ?? null,
      ]);

      for (const l of data.lineas) {
        await client.query(`
          INSERT INTO lineas_factura (factura_id, servicio_id, descripcion, precio_unit, cantidad, subtotal)
          VALUES ($1,$2,$3,$4,$5,$6)
        `, [factura.id, l.servicio_id ?? null, l.descripcion, l.precio_unit, l.cantidad, l.precio_unit * l.cantidad]);
      }

      return factura;
    });
  },

  async actualizar(schema: string, id: string, data: FacturaUpdate) {
    return withTenant(schema, 'system', 'admin', async (client) => {
      const campos = Object.keys(data) as (keyof FacturaUpdate)[];
      if (!campos.length) return null;
      const extras: Record<string, any> = {};
      if (data.estado === 'emitida') extras.emitida_at = new Date();
      if (data.estado === 'cobrada') extras.cobrada_at = new Date();

      const allCampos = [...campos, ...Object.keys(extras)];
      const allVals   = [...campos.map(k => data[k]), ...Object.values(extras)];
      const sets = allCampos.map((k, i) => `${k} = $${i + 2}`).join(', ');

      const { rows } = await client.query(
        `UPDATE facturas SET ${sets}, updated_at = NOW() WHERE id = $1 RETURNING *`,
        [id, ...allVals]
      );
      return rows[0] ?? null;
    });
  },
};
