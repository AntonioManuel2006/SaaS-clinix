import { NextRequest, NextResponse } from 'next/server';
import { PacienteCreateSchema } from '@/schemas/paciente.schema';
import { PacientesService } from '@/services/pacientes.service';
import { checkPermiso, PermisoError } from '@/lib/rbac';
import { logAction } from '@/lib/audit';
import * as Sentry from '@sentry/nextjs';
import { randomUUID } from 'crypto';

// ── Demo store en memoria ──────────────────────────────────────────────────
const demoStore: any[] = [
  { id: '1', nombre: 'María', apellidos: 'García López',    telefono: '645 123 456', email: 'maria.garcia@email.com',  fecha_nacimiento: null, activo: true, created_at: new Date().toISOString(), tiene_alergias: false },
  { id: '2', nombre: 'Carlos', apellidos: 'Martínez Ruiz', telefono: '612 987 654', email: 'c.martinez@email.com',    fecha_nacimiento: null, activo: true, created_at: new Date().toISOString(), tiene_alergias: false },
  { id: '3', nombre: 'Ana',    apellidos: 'López García',  telefono: '678 345 678', email: 'ana.lopez@email.com',     fecha_nacimiento: null, activo: true, created_at: new Date().toISOString(), tiene_alergias: false },
];

export async function GET(req: NextRequest) {
  const tenantSchema = req.headers.get('x-tenant-schema')!;
  const userId       = req.headers.get('x-user-id')!;
  const tenantId     = req.headers.get('x-tenant-id')!;
  const rol          = req.headers.get('x-user-rol')!;

  try {
    checkPermiso(rol, 'pacientes:read');

    if (process.env.DEMO_MODE === 'true') {
      const q = new URL(req.url).searchParams.get('q')?.toLowerCase();
      const result = q
        ? demoStore.filter(p => `${p.nombre} ${p.apellidos}`.toLowerCase().includes(q))
        : [...demoStore];
      return NextResponse.json(result);
    }

    const q = new URL(req.url).searchParams.get('q') ?? undefined;
    const pacientes = await PacientesService.listar(tenantSchema, userId, rol, q);
    logAction({ userId, tenantId, action: 'READ', tabla: 'pacientes' });
    return NextResponse.json(pacientes);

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
    checkPermiso(rol, 'pacientes:create');

    const body   = await req.json();
    const parsed = PacienteCreateSchema.safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    if (process.env.DEMO_MODE === 'true') {
      const nuevo = {
        id:               randomUUID(),
        nombre:           parsed.data.nombre,
        apellidos:        parsed.data.apellidos,
        telefono:         parsed.data.telefono ?? null,
        email:            parsed.data.email || null,
        fecha_nacimiento: parsed.data.fecha_nacimiento ?? null,
        activo:           true,
        created_at:       new Date().toISOString(),
        tiene_alergias:   !!parsed.data.alergias,
        notas:            parsed.data.notas ?? null,
      };
      demoStore.unshift(nuevo);
      return NextResponse.json(nuevo, { status: 201 });
    }

    const paciente = await PacientesService.crear(tenantSchema, parsed.data, userId);
    logAction({ userId, tenantId, action: 'CREATE', tabla: 'pacientes', recordId: paciente.id });
    return NextResponse.json(paciente, { status: 201 });

  } catch (err) {
    if (err instanceof PermisoError)
      return NextResponse.json({ error: err.message }, { status: 403 });
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
