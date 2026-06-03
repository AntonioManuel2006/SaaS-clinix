import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { PacienteUpdateSchema } from '@/schemas/paciente.schema';
import { PacientesService } from '@/services/pacientes.service';
import { checkPermiso, PermisoError } from '@/lib/rbac';
import { logAction } from '@/lib/audit';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const tenantSchema = req.headers.get('x-tenant-schema')!;
  const userId       = req.headers.get('x-user-id')!;
  const tenantId     = req.headers.get('x-tenant-id')!;
  const rol          = req.headers.get('x-user-rol')!;

  try {
    checkPermiso(rol, 'pacientes:read');
    const paciente = await PacientesService.obtener(tenantSchema, params.id, userId, rol);
    if (!paciente) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });
    logAction({ userId, tenantId, action: 'READ', tabla: 'pacientes', recordId: params.id });
    return NextResponse.json(paciente);

  } catch (err) {
    if (err instanceof PermisoError)
      return NextResponse.json({ error: err.message }, { status: 403 });
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const tenantSchema = req.headers.get('x-tenant-schema')!;
  const userId       = req.headers.get('x-user-id')!;
  const tenantId     = req.headers.get('x-tenant-id')!;
  const rol          = req.headers.get('x-user-rol')!;

  try {
    checkPermiso(rol, 'pacientes:update');

    const body   = await req.json();
    const parsed = PacienteUpdateSchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const result = await PacientesService.actualizar(tenantSchema, params.id, parsed.data, userId, rol);
    if (!result) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });

    logAction({ userId, tenantId, action: 'UPDATE', tabla: 'pacientes', recordId: params.id });
    return NextResponse.json(result);

  } catch (err) {
    if (err instanceof PermisoError)
      return NextResponse.json({ error: err.message }, { status: 403 });
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
