import { NextRequest, NextResponse } from 'next/server';
import { generarSecreto2FA } from '@/lib/totp';
import { encrypt } from '@/lib/encrypt';
import { demoTotpStore } from '@/lib/demo-store';

export async function POST(req: NextRequest) {
  const userId = req.headers.get('x-user-id')!;
  const email  = req.headers.get('x-user-email')!;

  const { secretoBase32, urlQR } = generarSecreto2FA(email);

  if (process.env.DEMO_MODE === 'true') {
    demoTotpStore.set(userId, secretoBase32);
    return NextResponse.json({ secretoBase32, urlQR });
  }

  const { dbQuery } = await import('@/lib/db');
  await dbQuery(
    `UPDATE users SET totp_secret_enc = $1 WHERE id = $2`,
    [encrypt(secretoBase32), userId]
  );

  return NextResponse.json({ secretoBase32, urlQR });
}
