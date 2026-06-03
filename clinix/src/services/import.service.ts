import * as XLSX from 'xlsx';
import { z } from 'zod';
import { withTenant } from '@/lib/db';
import { encrypt } from '@/lib/encrypt';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);

const FORMATOS_FECHA = [
  'DD/MM/YYYY','D/M/YYYY','DD-MM-YYYY','YYYY-MM-DD',
  'DD/MM/YY','D/M/YY','MM/DD/YYYY',
];

function parseFecha(raw: string): string | null {
  if (!raw) return null;
  for (const fmt of FORMATOS_FECHA) {
    const d = dayjs(String(raw).trim(), fmt, true);
    if (d.isValid()) return d.format('YYYY-MM-DD');
  }
  return null;
}

function limpiarTelefono(raw: string): string {
  return String(raw).replace(/[\s\-().+]/g, '').replace(/^(0034|34)/, '');
}

function normalizarNombre(raw: string): string {
  return String(raw).trim()
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase());
}

const FilaPacienteSchema = z.object({
  nombre:           z.string().min(1, 'Nombre requerido'),
  apellidos:        z.string().min(1, 'Apellidos requeridos'),
  fecha_nacimiento: z.string().nullable().optional(),
  dni:              z.string().nullable().optional(),
  telefono:         z.string().nullable().optional(),
  email:            z.string().email().optional().nullable().or(z.literal('')),
  alergias:         z.string().nullable().optional(),
  notas:            z.string().nullable().optional(),
});

export const ImportService = {

  async procesarArchivo(
    buffer: Buffer,
    tenantSchema: string,
    tipo: string,
    columnMapping?: Record<string, string>
  ) {
    const wb    = XLSX.read(buffer, { type: 'buffer' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rawRows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    if (tipo === 'pacientes') {
      return this.importarPacientes(rawRows, tenantSchema, columnMapping);
    }
    throw new Error(`Tipo de importación desconocido: ${tipo}`);
  },

  async importarPacientes(
    rows: any[],
    tenantSchema: string,
    mapping?: Record<string, string>
  ) {
    const resultado = { importados: 0, advertencias: 0, errores: [] as any[] };
    const LOTE = 50;

    for (let i = 0; i < rows.length; i += LOTE) {
      const lote = rows.slice(i, i + LOTE);
      await Promise.all(lote.map(async (raw, localIdx) => {
        const fila = i + localIdx + 2;
        try {
          const mapped: any = {};
          if (mapping) {
            Object.entries(mapping).forEach(([fileCol, schemaField]) => {
              if (schemaField !== '_skip') mapped[schemaField] = raw[fileCol];
            });
          } else {
            Object.assign(mapped, {
              nombre:           raw['Nombre']          ?? raw['nombre']           ?? '',
              apellidos:        raw['Apellidos']        ?? raw['apellidos']        ?? '',
              fecha_nacimiento: raw['F. Nacimiento']   ?? raw['Fecha Nacimiento'] ?? raw['fecha_nacimiento'] ?? '',
              dni:              raw['DNI']              ?? raw['DNI/NIE']          ?? raw['dni']             ?? '',
              telefono:         raw['Teléfono']         ?? raw['Telefono']         ?? raw['telefono']        ?? '',
              email:            raw['Email']            ?? raw['email']            ?? raw['Correo']          ?? '',
              alergias:         raw['Alergias']         ?? raw['alergias']         ?? '',
              notas:            raw['Observaciones']   ?? raw['Notas']            ?? raw['notas']           ?? '',
            });
          }

          mapped.nombre    = normalizarNombre(mapped.nombre);
          mapped.apellidos = normalizarNombre(mapped.apellidos);
          if (mapped.telefono)         mapped.telefono         = limpiarTelefono(mapped.telefono);
          if (mapped.fecha_nacimiento) mapped.fecha_nacimiento = parseFecha(mapped.fecha_nacimiento);

          const parsed = FilaPacienteSchema.safeParse(mapped);
          if (!parsed.success) {
            resultado.errores.push({
              fila,
              campo:   parsed.error.issues[0].path.join('.'),
              mensaje: parsed.error.issues[0].message,
            });
            return;
          }

          const d = parsed.data;
          await withTenant(tenantSchema, 'import', 'admin', async (client) => {
            await client.query(`
              INSERT INTO pacientes
                (nombre, apellidos, fecha_nacimiento, dni_enc, telefono, email, alergias_enc, notas, importado_at)
              VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW())
              ON CONFLICT DO NOTHING
            `, [
              d.nombre, d.apellidos, d.fecha_nacimiento ?? null,
              d.dni ? encrypt(d.dni) : null,
              d.telefono ?? null,
              d.email || null,
              d.alergias ? encrypt(d.alergias) : null,
              d.notas ?? null,
            ]);
          });

          resultado.importados++;

        } catch (err: any) {
          resultado.errores.push({ fila, mensaje: err.message });
        }
      }));
    }

    if (resultado.errores.length > 0) resultado.advertencias = resultado.errores.length;
    return resultado;
  },
};
