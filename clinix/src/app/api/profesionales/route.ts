import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { z } from 'zod';
import { ProfesionalesService } from '@/services/profesionales.service';
import { checkPermiso, PermisoError } from '@/lib/rbac';
import { logAction } from '@/lib/audit';

const ProfesionalCreateSchema = z.object({
  user_id:      z.string().uuid(),
  nombre:       z.string().min(1).max(200),
  especialidad: z.string().max(100).optional(),
  color:        z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export async function GET(req: NextRequest) {
  const tenantSchema = req.headers.get('x-tenant-schema')!;
  const userId       = req.headers.get('x-user-id')!;
  const tenantId     = req.headers.get('x-tenant-id')!;
  const rol          = req.headers.get('x-user-rol')!;

  try {
    checkPermiso(rol, 'profesionales:manage');
    const profesionales = await ProfesionalesService.listar(tenantSchema, userId, rol);
    logAction({ userId, tenantId, action: 'READ', tabla: 'profesionales' });
    return NextResponse.json(profesionales);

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
    checkPermiso(rol, 'profesionales:manage');

    const body   = await req.json();
    const parsed = ProfesionalCreateSchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const profesional = await ProfesionalesService.crear(tenantSchema, parsed.data, userId);
    logAction({ userId, tenantId, action: 'CREATE', tabla: 'profesionales', recordId: profesional.id });
    return NextResponse.json(profesional, { status: 201 });

  } catch (err) {
    if (err instanceof PermisoError)
      return NextResponse.json({ error: err.message }, { status: 403 });
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
