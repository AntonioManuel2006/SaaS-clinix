import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { ImportService } from '@/services/import.service';
import { checkPermiso, PermisoError } from '@/lib/rbac';
import { logAction } from '@/lib/audit';
import { checkRateLimit } from '@/lib/redis';

export async function POST(req: NextRequest) {
  const tenantSchema = req.headers.get('x-tenant-schema')!;
  const userId       = req.headers.get('x-user-id')!;
  const tenantId     = req.headers.get('x-tenant-id')!;
  const rol          = req.headers.get('x-user-rol')!;

  try {
    checkPermiso(rol, 'admin:all');

    const { ok } = await checkRateLimit(`import:${tenantId}`, 3, 3600);
    if (!ok) {
      return NextResponse.json({ error: 'Límite de importaciones alcanzado (3/hora)' }, { status: 429 });
    }

    const formData = await req.formData();
    const file     = formData.get('file') as File;
    const tipo     = formData.get('tipo') as string ?? 'pacientes';

    if (!file) return NextResponse.json({ error: 'Archivo requerido' }, { status: 400 });

    const buffer    = Buffer.from(await file.arrayBuffer());
    const resultado = await ImportService.procesarArchivo(buffer, tenantSchema, tipo);

    logAction({ userId, tenantId, action: 'IMPORT', tabla: tipo, payload: { importados: resultado.importados } });
    return NextResponse.json(resultado);

  } catch (err) {
    if (err instanceof PermisoError)
      return NextResponse.json({ error: err.message }, { status: 403 });
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
