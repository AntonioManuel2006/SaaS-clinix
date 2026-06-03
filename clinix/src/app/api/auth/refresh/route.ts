import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, signAccessToken, signRefreshToken, hashToken } from '@/lib/jwt';
import { setAuthCookies, clearAuthCookies } from '@/lib/cookies';

export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get('refresh_token')?.value;
  if (!refreshToken) {
    return NextResponse.json({ error: 'Sin refresh token' }, { status: 401 });
  }

  try {
    const payload = await verifyToken(refreshToken);

    // Demo mode: no hay DB, renovar directamente
    if (process.env.DEMO_MODE === 'true') {
      const tokenPayload = {
        sub:           payload.sub,
        tenant_id:     payload.tenant_id,
        tenant_schema: payload.tenant_schema,
        email:         payload.email,
        rol:           payload.rol,
      };
      const newAccess  = await signAccessToken(tokenPayload);
      const newRefresh = await signRefreshToken(tokenPayload);
      const res = NextResponse.json({ ok: true });
      setAuthCookies(res, newAccess, newRefresh);
      return res;
    }

    // Producción: verificar contra DB
    const { dbQuery } = await import('@/lib/db');
    const hash        = hashToken(refreshToken);

    const { rows } = await dbQuery(
      `SELECT * FROM refresh_tokens WHERE token_hash = $1 AND revoked = false`,
      [hash]
    );

    if (!rows[0]) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    if (rows[0].used_at) {
      await dbQuery(
        `UPDATE refresh_tokens SET revoked = true WHERE user_id = $1`,
        [payload.sub]
      );
      const res = NextResponse.json({ error: 'Sesión comprometida' }, { status: 401 });
      clearAuthCookies(res);
      return res;
    }

    await dbQuery(
      `UPDATE refresh_tokens SET used_at = NOW() WHERE token_hash = $1`,
      [hash]
    );

    const tokenPayload = {
      sub:           payload.sub,
      tenant_id:     payload.tenant_id,
      tenant_schema: payload.tenant_schema,
      email:         payload.email,
      rol:           payload.rol,
    };
    const newAccess  = await signAccessToken(tokenPayload);
    const newRefresh = await signRefreshToken(tokenPayload);

    await dbQuery(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
       VALUES ($1,$2, NOW() + INTERVAL '7 days')`,
      [payload.sub, hashToken(newRefresh)]
    );

    const res = NextResponse.json({ ok: true });
    setAuthCookies(res, newAccess, newRefresh);
    return res;

  } catch {
    const res = NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    clearAuthCookies(res);
    return res;
  }
}

// El middleware hace GET redirect a este endpoint — lo tratamos igual que POST
export { POST as GET };
