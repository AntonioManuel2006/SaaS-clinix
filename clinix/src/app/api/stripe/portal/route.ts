import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { dbQuery } from '@/lib/db';
import * as Sentry from '@sentry/nextjs';

export async function POST(req: NextRequest) {
  const tenantId = req.headers.get('x-tenant-id')!;

  try {
    const { rows } = await dbQuery(`SELECT stripe_customer_id FROM tenants WHERE id = $1`, [tenantId]);
    const tenant = rows[0];
    if (!tenant?.stripe_customer_id) {
      return NextResponse.json({ error: 'No hay suscripción activa' }, { status: 400 });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer:   tenant.stripe_customer_id,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL}/ajustes`,
    });

    return NextResponse.json({ url: session.url });

  } catch (err) {
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
