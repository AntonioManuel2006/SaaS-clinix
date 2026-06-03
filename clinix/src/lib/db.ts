import { Pool, PoolClient } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false,
});

pool.on('error', (err) => {
  console.error('PostgreSQL pool error:', err);
});

export async function withTenant<T>(
  tenantSchema: string,
  userId: string,
  userRol: string,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query(`SET search_path TO "${tenantSchema}", public`);
    await client.query(`SET LOCAL app.current_user_id = '${userId}'`);
    await client.query(`SET LOCAL app.current_rol = '${userRol}'`);
    return await fn(client);
  } finally {
    client.release();
  }
}

export async function dbQuery<T = any>(
  text: string,
  params?: any[]
): Promise<{ rows: T[]; rowCount: number }> {
  const start = Date.now();
  const res = await pool.query(text, params);
  if (process.env.NODE_ENV === 'development') {
    console.log('Query', { text: text.slice(0, 80), duration: Date.now() - start, rows: res.rowCount });
  }
  return res as { rows: T[]; rowCount: number };
}

export { pool };
