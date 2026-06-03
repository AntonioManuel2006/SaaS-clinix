import { pool } from '../src/lib/db';
import fs from 'fs';
import path from 'path';

interface Migration { version: number; nombre: string; sql: string; }

function getMigraciones(): Migration[] {
  const dir = path.join(process.cwd(), 'migrations');
  return fs.readdirSync(dir)
    .filter(f => f.match(/^V\d+__.*\.sql$/))
    .sort()
    .map(f => {
      const version = parseInt(f.match(/^V(\d+)/)?.[1] || '0');
      return { version, nombre: f, sql: fs.readFileSync(path.join(dir, f), 'utf8') };
    });
}

async function migrarSchema(schema: string, migraciones: Migration[]) {
  const client = await pool.connect();
  try {
    await client.query(`SET search_path TO "${schema}", public`);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        nombre VARCHAR(200),
        aplicada_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    const { rows } = await client.query(`SELECT MAX(version) AS max_v FROM schema_migrations`);
    const versionActual = rows[0]?.max_v ?? 0;
    const pendientes    = migraciones.filter(m => m.version > versionActual);

    for (const m of pendientes) {
      if (!m.nombre.includes('tenant')) continue;
      await client.query('BEGIN');
      try {
        await client.query(m.sql);
        await client.query(
          `INSERT INTO schema_migrations (version, nombre) VALUES ($1,$2)`,
          [m.version, m.nombre]
        );
        await client.query('COMMIT');
        console.log(`  ✓ ${schema}: V${m.version} aplicada`);
      } catch (e) {
        await client.query('ROLLBACK');
        throw new Error(`Fallo en ${schema} V${m.version}: ${e}`);
      }
    }
  } finally {
    client.release();
  }
}

export async function migrarTodos() {
  const migraciones = getMigraciones();
  const { rows: tenants } = await pool.query(
    `SELECT schema_name FROM tenants WHERE activo = true`
  );

  console.log(`Migrando ${tenants.length} tenants...`);

  const LOTE = 10;
  for (let i = 0; i < tenants.length; i += LOTE) {
    const lote = tenants.slice(i, i + LOTE);
    await Promise.all(lote.map(t => migrarSchema(t.schema_name, migraciones)));
    console.log(`Lote ${Math.ceil(i / LOTE) + 1} completado`);
  }

  console.log('✅ Todas las migraciones aplicadas');
}

if (require.main === module) {
  migrarTodos().catch(err => { console.error(err); process.exit(1); });
}
