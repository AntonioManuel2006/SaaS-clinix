import { NextRequest, NextResponse } from 'next/server';
import { verificarCodigo, generarBackupCodes } from '@/lib/totp';
import { demoTotpStore } from '@/lib/demo-store';
import { z } from 'zod';

const VerifySchema = z.object({
  codigo: z.string().length(6),
});

export async function POST(req: NextRequest) {
  const userId = req.headers.get('x-user-id')!;

  const body   = await req.json();
  const parsed = VerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Código inválido' }, { status: 400 });
  }

  if (process.env.DEMO_MODE === 'true') {
    const secreto = demoTotpStore.get(userId);
    if (!secreto) {
      return NextResponse.json({ error: 'Configura el 2FA primero' }, { status: 400 });
    }
    const valido = verificarCodigo(secreto, parsed.data.codigo);
    if (!valido) {
      return NextResponse.json({ error: 'Código incorrecto' }, { status: 401 });
    }
    return NextResponse.json({ ok: true, backupCodes: generarBackupCodes() });
  }

  const { dbQuery }  = await import('@/lib/db');
  const { decrypt }  = await import('@/lib/encrypt');
  const bcrypt       = (await import('bcryptjs')).default;

  const { rows } = await dbQuery(
    `SELECT totp_secret_enc, totp_activo FROM users WHERE id = $1`, [userId]
  );
  const user = rows[0];
  if (!user?.totp_secret_enc) {
    return NextResponse.json({ error: 'Configura el 2FA primero' }, { status: 400 });
  }

  const secreto = decrypt(user.totp_secret_enc);
  const valido  = verificarCodigo(secreto, parsed.data.codigo);
  if (!valido) {
    return NextResponse.json({ error: 'Código incorrecto' }, { status: 401 });
  }

  if (!user.totp_activo) {
    const backupCodes  = generarBackupCodes();
    const backupHashes = await Promise.all(backupCodes.map((c: string) => bcrypt.hash(c, 10)));
    await dbQuery(
      `UPDATE users SET totp_activo = true, backup_codes = $1 WHERE id = $2`,
      [backupHashes, userId]
    );
    return NextResponse.json({ ok: true, backupCodes });
  }

  return NextResponse.json({ ok: true });
}
