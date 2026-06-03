import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { dbQuery } from '@/lib/db';
import * as Sentry from '@sentry/nextjs';
import { z } from 'zod';

const CheckoutSchema = z.object({
  plan: z.enum(['basico','pro','pro_anual']),
});

export async function POST(req: NextRequest) {
  const tenantId = req.headers.get('x-tenant-id')!;

  try {
    const body   = await req.json();
    const parsed = CheckoutSchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: 'Plan inválido' }, { status: 400 });

    const { rows } = await dbQuery(`SELECT * FROM tenants WHERE id = $1`, [tenantId]);
    const tenant = rows[0];
    if (!tenant) return NextResponse.json({ error: 'Clínica no encontrada' }, { status: 404 });

    const priceMap: Record<string, string> = {
      basico:    process.env.STRIPE_PRICE_BASIC_MONTHLY!,
      pro:       process.env.STRIPE_PRICE_PRO_MONTHLY!,
      pro_anual: process.env.STRIPE_PRICE_PRO_ANNUAL!,
    };

    const session = await stripe.checkout.sessions.create({
      customer:       tenant.stripe_customer_id ?? undefined,
      customer_email: tenant.stripe_customer_id ? undefined : tenant.email_contacto,
      mode:           'subscription',
      line_items:     [{ price: priceMap[parsed.data.plan], quantity: 1 }],
      success_url:    `${process.env.NEXT_PUBLIC_APP_URL}/ajustes?upgraded=1`,
      cancel_url:     `${process.env.NEXT_PUBLIC_APP_URL}/ajustes`,
      metadata:       { tenant_id: tenantId },
      locale:         'es',
    });

    return NextResponse.json({ url: session.url });

  } catch (err) {
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
