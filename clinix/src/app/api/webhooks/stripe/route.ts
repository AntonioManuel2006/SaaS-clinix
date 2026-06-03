import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { stripe } from '@/lib/stripe';
import { dbQuery } from '@/lib/db';
import * as Sentry from '@sentry/nextjs';

export async function POST(req: NextRequest) {
  const body      = await req.text();
  const signature = req.headers.get('stripe-signature')!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body, signature, process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return new NextResponse('Webhook inválido', { status: 400 });
  }

  try {
    switch (event.type) {

      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const tenantId = session.metadata?.tenant_id;
        if (!tenantId) break;
        await dbQuery(
          `UPDATE tenants SET stripe_customer_id = $1, stripe_sub_id = $2, plan = 'basico'
           WHERE id = $3`,
          [session.customer, session.subscription, tenantId]
        );
        break;
      }

      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription;
        const planMap: Record<string, string> = {
          [process.env.STRIPE_PRICE_BASIC_MONTHLY!]: 'basico',
          [process.env.STRIPE_PRICE_PRO_MONTHLY!]:   'pro',
          [process.env.STRIPE_PRICE_PRO_ANNUAL!]:    'pro_anual',
        };
        const priceId = sub.items.data[0]?.price.id;
        const plan    = planMap[priceId] ?? 'basico';
        await dbQuery(
          `UPDATE tenants SET plan = $1 WHERE stripe_sub_id = $2`,
          [plan, sub.id]
        );
        break;
      }

      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice;
        await dbQuery(
          `UPDATE tenants SET activo = true WHERE stripe_customer_id = $1`,
          [invoice.customer]
        );
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        await dbQuery(
          `UPDATE tenants SET activo = false WHERE stripe_customer_id = $1`,
          [invoice.customer]
        );
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        await dbQuery(
          `UPDATE tenants SET activo = false, plan = 'cancelled' WHERE stripe_sub_id = $1`,
          [sub.id]
        );
        break;
      }
    }
  } catch (err) {
    Sentry.captureException(err);
  }

  return NextResponse.json({ received: true });
}
