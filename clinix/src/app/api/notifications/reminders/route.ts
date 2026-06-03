import { NextRequest, NextResponse } from 'next/server';
import { procesarRecordatorios } from '@/services/notifications.service';
import * as Sentry from '@sentry/nextjs';

export async function POST(req: NextRequest) {
  // Proteger con clave secreta (para cron jobs externos)
  const authHeader = req.headers.get('authorization');
  const expected   = `Bearer ${process.env.CRON_SECRET ?? ''}`;
  if (!process.env.CRON_SECRET || authHeader !== expected) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    await procesarRecordatorios();
    return NextResponse.json({ ok: true });
  } catch (err) {
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
