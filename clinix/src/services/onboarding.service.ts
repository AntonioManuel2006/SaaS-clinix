import { pool, dbQuery } from '@/lib/db';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { enviarEmail } from '@/lib/resend';

function slugify(nombre: string): string {
  return nombre.toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 50);
}

function generarPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
  return Array.from({ length: 12 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join('');
}

export async function crearTenant(data: {
  nombre: string;
  email: string;
  plan?: string;
}) {
  const slug         = slugify(data.nombre);
  const schemaName   = `tenant_${slug}`;
  const tempPassword = generarPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 12);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(`
      INSERT INTO tenants (nombre, slug, schema_name, plan, email_contacto, trial_ends_at)
      VALUES ($1,$2,$3,$4,$5, NOW() + INTERVAL '14 days')
      RETURNING *
    `, [data.nombre, slug, schemaName, data.plan ?? 'trial', data.email]);

    const tenant = rows[0];

    await client.query(`
      INSERT INTO users (tenant_id, email, password_hash, rol, nombre)
      VALUES ($1,$2,$3,'admin',$4)
    `, [tenant.id, data.email, passwordHash, data.nombre]);

    await client.query(`CREATE SCHEMA "${schemaName}"`);

    const tenantSQL = fs.readFileSync(
      path.join(process.cwd(), 'migrations/V002__tenant_schema_base.sql'),
      'utf8'
    );
    await client.query(`SET search_path TO "${schemaName}", public`);
    await client.query(tenantSQL);

    await client.query(`
      INSERT INTO servicios (nombre, precio_base, duracion_min) VALUES
      ('Consulta general', 50.00, 30),
      ('Revisión', 35.00, 20),
      ('Primera visita', 75.00, 60)
    `);

    await client.query('COMMIT');

    await enviarEmail({
      to:      data.email,
      subject: `Bienvenido a Clinix — ${data.nombre}`,
      html: `
        <h2>¡Tu clínica ya está lista!</h2>
        <p>Accede en: <a href="${process.env.NEXT_PUBLIC_APP_URL}">${process.env.NEXT_PUBLIC_APP_URL}</a></p>
        <p><strong>Email:</strong> ${data.email}</p>
        <p><strong>Contraseña temporal:</strong> ${tempPassword}</p>
        <p><em>Cámbiala al entrar por primera vez.</em></p>
        <p>Tu trial de 14 días comienza hoy.</p>
      `,
    });

    return tenant;

  } catch (err) {
    await client.query('ROLLBACK');
    await client.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`).catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
