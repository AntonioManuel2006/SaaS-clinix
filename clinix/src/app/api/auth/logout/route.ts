import { NextRequest, NextResponse } from 'next/server';
import { hashToken } from '@/lib/jwt';
import { dbQuery } from '@/lib/db';
import { clearAuthCookies } from '@/lib/cookies';
import { logAction } from '@/lib/audit';

export async function DELETE(req: NextRequest) {
  const userId   = req.headers.get('x-user-id');
  const tenantId = req.headers.get('x-tenant-id');
  const refreshToken = req.cookies.get('refresh_token')?.value;

  if (refreshToken) {
    await dbQuery(
      `UPDATE refresh_tokens SET revoked = true WHERE token_hash = $1`,
      [hashToken(refreshToken)]
    ).catch(() => {});
  }

  if (userId && tenantId) {
    logAction({ userId, tenantId, action: 'LOGOUT' });
  }

  const res = NextResponse.json({ ok: true });
  clearAuthCookies(res);
  return res;
}
