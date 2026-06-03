import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { CitaCreateSchema } from '@/schemas/cita.schema';
import { CitasService } from '@/services/citas.service';
import { checkPermiso, PermisoError } from '@/lib/rbac';
import { logAction } from '@/lib/audit';

export async function GET(req: NextRequest) {
  const tenantSchema = req.headers.get('x-tenant-schema')!;
  const userId       = req.headers.get('x-user-id')!;
  const tenantId     = req.headers.get('x-tenant-id')!;
  const rol          = req.headers.get('x-user-rol')!;

  try {
    checkPermiso(rol, 'citas:read');

    const { searchParams } = new URL(req.url);
    const desde       = searchParams.get('desde');
    const hasta       = searchParams.get('hasta');
    const profesionalId = searchParams.get('profesional_id');

    const citas = await CitasService.listar(tenantSchema, userId, rol, {
      desde:       desde       ? new Date(desde) : undefined,
      hasta:       hasta       ? new Date(hasta) : undefined,
      profesionalId: profesionalId ?? undefined,
    });

    logAction({ userId, tenantId, action: 'READ', tabla: 'citas' });
    return NextResponse.json(citas);

  } catch (err) {
    if (err instanceof PermisoError)
      return NextResponse.json({ error: err.message }, { status: 403 });
    Sentry.captureException(err, { extra: { tenantSchema, userId } });
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const tenantSchema = req.headers.get('x-tenant-schema')!;
  const userId       = req.headers.get('x-user-id')!;
  const tenantId     = req.headers.get('x-tenant-id')!;
  const rol          = req.headers.get('x-user-rol')!;

  try {
    checkPermiso(rol, 'citas:create');

    const body   = await req.json();
    const parsed = CitaCreateSchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const cita = await CitasService.crear(tenantSchema, parsed.data, userId);

    logAction({ userId, tenantId, action: 'CREATE', tabla: 'citas', recordId: cita.id });
    return NextResponse.json(cita, { status: 201 });

  } catch (err) {
    if (err instanceof PermisoError)
      return NextResponse.json({ error: err.message }, { status: 403 });
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
