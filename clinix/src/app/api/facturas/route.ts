import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { FacturaCreateSchema } from '@/schemas/factura.schema';
import { FacturasService } from '@/services/facturas.service';
import { checkPermiso, PermisoError } from '@/lib/rbac';
import { logAction } from '@/lib/audit';

export async function GET(req: NextRequest) {
  const tenantSchema = req.headers.get('x-tenant-schema')!;
  const userId       = req.headers.get('x-user-id')!;
  const tenantId     = req.headers.get('x-tenant-id')!;
  const rol          = req.headers.get('x-user-rol')!;

  try {
    checkPermiso(rol, 'facturas:read');
    const { searchParams } = new URL(req.url);
    const facturas = await FacturasService.listar(tenantSchema, userId, rol, {
      estado:     searchParams.get('estado') ?? undefined,
      pacienteId: searchParams.get('paciente_id') ?? undefined,
    });
    logAction({ userId, tenantId, action: 'READ', tabla: 'facturas' });
    return NextResponse.json(facturas);

  } catch (err) {
    if (err instanceof PermisoError)
      return NextResponse.json({ error: err.message }, { status: 403 });
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const tenantSchema = req.headers.get('x-tenant-schema')!;
  const userId       = req.headers.get('x-user-id')!;
  const tenantId     = req.headers.get('x-tenant-id')!;
  const rol          = req.headers.get('x-user-rol')!;

  try {
    checkPermiso(rol, 'facturas:create');

    const body   = await req.json();
    const parsed = FacturaCreateSchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const factura = await FacturasService.crear(tenantSchema, parsed.data, userId);
    logAction({ userId, tenantId, action: 'CREATE', tabla: 'facturas', recordId: factura.id });
    return NextResponse.json(factura, { status: 201 });

  } catch (err) {
    if (err instanceof PermisoError)
      return NextResponse.json({ error: err.message }, { status: 403 });
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
