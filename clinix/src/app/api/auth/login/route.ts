import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { signAccessToken, signRefreshToken, hashToken } from '@/lib/jwt';
import { setAuthCookies } from '@/lib/cookies';
import { logAction } from '@/lib/audit';

const LoginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

// Demo user — sin DB
const DEMO_USER = {
  id:            '00000000-0000-0000-0000-000000000001',
  tenant_id:     '00000000-0000-0000-0000-000000000002',
  schema_name:   'tenant_demo',
  email:         'demo@clinix.es',
  password:      'demo1234',
  rol:           'admin',
  activo:        true,
  tenant_activo: true,
  totp_activo:   false,
};

async function loginDemo(email: string, password: string): Promise<NextResponse> {
  if (
    email.toLowerCase() !== DEMO_USER.email ||
    password !== DEMO_USER.password
  ) {
    return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
  }

  const tokenPayload = {
    sub:           DEMO_USER.id,
    tenant_id:     DEMO_USER.tenant_id,
    tenant_schema: DEMO_USER.schema_name,
    email:         DEMO_USER.email,
    rol:           DEMO_USER.rol,
  };

  const accessToken  = await signAccessToken(tokenPayload);
  const refreshToken = await signRefreshToken(tokenPayload);

  const res = NextResponse.json({ ok: true, rol: DEMO_USER.rol });
  setAuthCookies(res, accessToken, refreshToken);
  return res;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown';

  try {
    const body   = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    const { email, password } = parsed.data;

    // Modo demo: no requiere DB ni Redis
    if (process.env.DEMO_MODE === 'true') {
      return loginDemo(email, password);
    }

    // ─── Producción: DB + Redis ───────────────────────────
    const bcrypt        = (await import('bcryptjs')).default;
    const { dbQuery }   = await import('@/lib/db');
    const { redis }     = await import('@/lib/redis');
    const Sentry        = await import('@sentry/nextjs');

    const DUMMY_HASH = '$2b$12$dummyhashtopreventtimingattacks00000000000000000000000000';

    const emailKey = `login:email:${email}`;
    const ipKey    = `login:ip:${ip}`;

    const [intentosEmail, intentosIp] = await Promise.all([
      redis.incr(emailKey),
      redis.incr(ipKey),
    ]);
    await Promise.all([
      redis.expire(emailKey, 900),
      redis.expire(ipKey, 900),
    ]);

    if (intentosEmail > 5 || intentosIp > 20) {
      await new Promise(r => setTimeout(r, 1000));
      return NextResponse.json({ error: 'Demasiados intentos. Espera 15 minutos.' }, { status: 429 });
    }

    const { rows } = await dbQuery(
      `SELECT u.*, t.schema_name, t.activo as tenant_activo, t.plan
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE u.email = $1`,
      [email.toLowerCase()]
    );

    const user = rows[0];

    if (!user || !user.activo) {
      await bcrypt.compare(password, DUMMY_HASH);
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    if (!user.tenant_activo) {
      return NextResponse.json({ error: 'Cuenta suspendida' }, { status: 403 });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    if (user.totp_activo) {
      const tempToken = await signAccessToken({
        sub: user.id, tenant_id: user.tenant_id,
        tenant_schema: user.schema_name, email: user.email, rol: user.rol,
      });
      return NextResponse.json({ requires2FA: true, tempToken });
    }

    await Promise.all([redis.del(emailKey), redis.del(ipKey)]);

    const tokenPayload = {
      sub: user.id, tenant_id: user.tenant_id,
      tenant_schema: user.schema_name, email: user.email, rol: user.rol,
    };
    const accessToken  = await signAccessToken(tokenPayload);
    const refreshToken = await signRefreshToken(tokenPayload);

    await dbQuery(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, ip_address, user_agent)
       VALUES ($1,$2, NOW() + INTERVAL '7 days', $3, $4)`,
      [user.id, hashToken(refreshToken), ip, req.headers.get('user-agent')]
    );

    await dbQuery(`UPDATE users SET last_login_at = NOW() WHERE id = $1`, [user.id]);

    logAction({ userId: user.id, tenantId: user.tenant_id, action: 'LOGIN', ip });

    const res = NextResponse.json({ ok: true, rol: user.rol });
    setAuthCookies(res, accessToken, refreshToken);
    return res;

  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
