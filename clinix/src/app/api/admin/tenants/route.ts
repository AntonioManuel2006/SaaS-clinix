import { NextRequest, NextResponse } from 'next/server';
import { dbQuery } from '@/lib/db';
import { crearTenant } from '@/services/onboarding.service';
import * as Sentry from '@sentry/nextjs';
import { z } from 'zod';

export async function GET() {
  try {
    const { rows } = await dbQuery(`
      SELECT
        t.*,
        COUNT(DISTINCT u.id) FILTER (WHERE u.activo) AS usuarios_activos,
        (SELECT MAX(al.created_at) FROM audit_logs al WHERE al.tenant_id = t.id) AS ultimo_acceso
      FROM tenants t
      LEFT JOIN users u ON u.tenant_id = t.id
      GROUP BY t.id
      ORDER BY t.created_at DESC
    `);
    return NextResponse.json(rows);

  } catch (err) {
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

const TenantCreateSchema = z.object({
  nombre: z.string().min(2).max(200),
  email:  z.string().email(),
  plan:   z.enum(['trial','basico','pro']).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body   = await req.json();
    const parsed = TenantCreateSchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const tenant = await crearTenant(parsed.data);
    return NextResponse.json(tenant, { status: 201 });

  } catch (err: any) {
    Sentry.captureException(err);
    return NextResponse.json({ error: err.message ?? 'Error interno' }, { status: 500 });
  }
}
