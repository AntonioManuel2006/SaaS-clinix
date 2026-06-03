import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { z } from 'zod';
import { ServiciosService } from '@/services/servicios.service';
import { checkPermiso, PermisoError } from '@/lib/rbac';
import { logAction } from '@/lib/audit';

const ServicioCreateSchema = z.object({
  nombre:       z.string().min(1).max(200),
  descripcion:  z.string().max(500).optional(),
  precio_base:  z.number().positive(),
  duracion_min: z.number().int().min(5).max(480).default(30),
});

export async function GET(req: NextRequest) {
  const tenantSchema = req.headers.get('x-tenant-schema')!;
  const userId       = req.headers.get('x-user-id')!;
  const tenantId     = req.headers.get('x-tenant-id')!;
  const rol          = req.headers.get('x-user-rol')!;

  try {
    checkPermiso(rol, 'servicios:manage');
    const servicios = await ServiciosService.listar(tenantSchema, userId, rol);
    logAction({ userId, tenantId, action: 'READ', tabla: 'servicios' });
    return NextResponse.json(servicios);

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
    checkPermiso(rol, 'servicios:manage');

    const body   = await req.json();
    const parsed = ServicioCreateSchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const servicio = await ServiciosService.crear(tenantSchema, parsed.data, userId);
    logAction({ userId, tenantId, action: 'CREATE', tabla: 'servicios', recordId: servicio.id });
    return NextResponse.json(servicio, { status: 201 });

  } catch (err) {
    if (err instanceof PermisoError)
      return NextResponse.json({ error: err.message }, { status: 403 });
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
