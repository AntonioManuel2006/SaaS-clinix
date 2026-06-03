import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { HistorialCreateSchema } from '@/schemas/historial.schema';
import { HistorialesService } from '@/services/historiales.service';
import { checkPermiso, PermisoError } from '@/lib/rbac';
import { logAction } from '@/lib/audit';

export async function GET(req: NextRequest) {
  const tenantSchema = req.headers.get('x-tenant-schema')!;
  const userId       = req.headers.get('x-user-id')!;
  const tenantId     = req.headers.get('x-tenant-id')!;
  const rol          = req.headers.get('x-user-rol')!;

  try {
    checkPermiso(rol, 'historiales:read');
    const pacienteId = new URL(req.url).searchParams.get('paciente_id');
    if (!pacienteId)
      return NextResponse.json({ error: 'paciente_id requerido' }, { status: 400 });

    const historiales = await HistorialesService.listarPorPaciente(tenantSchema, pacienteId, userId, rol);
    logAction({ userId, tenantId, action: 'READ', tabla: 'historiales' });
    return NextResponse.json(historiales);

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
    checkPermiso(rol, 'historiales:create');

    const body   = await req.json();
    const parsed = HistorialCreateSchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const historial = await HistorialesService.crear(tenantSchema, parsed.data, userId);
    logAction({ userId, tenantId, action: 'CREATE', tabla: 'historiales', recordId: historial.id });
    return NextResponse.json(historial, { status: 201 });

  } catch (err) {
    if (err instanceof PermisoError)
      return NextResponse.json({ error: err.message }, { status: 403 });
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
