import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/jwt';

const PUBLIC_PATHS = [
  '/login', '/register',
  '/api/auth/login', '/api/auth/refresh',
  '/api/webhooks/stripe', '/api/health',
];

const ADMIN_PATHS = ['/admin', '/api/admin'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.some(p => pathname.startsWith(p))) {
    return addSecurityHeaders(NextResponse.next());
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown';

  // Rate limiting solo en producción (Redis no configurado en dev)
  if (process.env.NODE_ENV === 'production') {
    try {
      const { redis } = await import('@/lib/redis');
      const rateKey   = `rate:${ip}:${Math.floor(Date.now() / 60_000)}`;
      const count     = await redis.incr(rateKey);
      if (count === 1) await redis.expire(rateKey, 120);
      if (count > 200) {
        return new NextResponse('Too Many Requests', { status: 429 });
      }
    } catch { /* Redis no disponible */ }
  }

  const token = request.cookies.get('access_token')?.value;
  if (!token) {
    return pathname.startsWith('/api/')
      ? NextResponse.json({ error: 'No autorizado' }, { status: 401 })
      : NextResponse.redirect(new URL('/login', request.url));
  }

  let payload;
  try {
    payload = await verifyToken(token);
  } catch {
    const refreshToken = request.cookies.get('refresh_token')?.value;
    if (refreshToken) {
      return NextResponse.redirect(new URL('/api/auth/refresh', request.url));
    }
    const res = pathname.startsWith('/api/')
      ? NextResponse.json({ error: 'Token expirado' }, { status: 401 })
      : NextResponse.redirect(new URL('/login', request.url));
    (res as NextResponse).cookies.delete('access_token');
    (res as NextResponse).cookies.delete('refresh_token');
    return res;
  }

  if (ADMIN_PATHS.some(p => pathname.startsWith(p))) {
    const whitelist = (process.env.ADMIN_IP_WHITELIST ?? '').split(',');
    if (!whitelist.includes(ip)) {
      return new NextResponse('Forbidden', { status: 403 });
    }
    if (payload.rol !== 'superadmin') {
      return new NextResponse('Forbidden', { status: 403 });
    }
  }

  const response = NextResponse.next();
  response.headers.set('x-user-id',       payload.sub);
  response.headers.set('x-tenant-id',     payload.tenant_id);
  response.headers.set('x-tenant-schema', payload.tenant_schema);
  response.headers.set('x-user-rol',      payload.rol);
  response.headers.set('x-user-email',    payload.email);

  return addSecurityHeaders(response);
}

function addSecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set('X-Frame-Options',        'DENY');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy',        'strict-origin-when-cross-origin');
  res.headers.set('Permissions-Policy',     'camera=(), microphone=(), geolocation=()');
  if (process.env.NODE_ENV === 'production') {
    res.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)'],
};
