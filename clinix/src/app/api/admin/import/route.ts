import { NextRequest, NextResponse } from 'next/server';
import { dbQuery } from '@/lib/db';
import { ImportService } from '@/services/import.service';
import * as Sentry from '@sentry/nextjs';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file     = formData.get('file') as File;
    const tenantId = formData.get('tenant_id') as string;
    const tipo     = formData.get('tipo') as string ?? 'pacientes';

    if (!file || !tenantId)
      return NextResponse.json({ error: 'file y tenant_id requeridos' }, { status: 400 });

    const { rows: [tenant] } = await dbQuery(
      `SELECT schema_name FROM tenants WHERE id = $1`, [tenantId]
    );
    if (!tenant) return NextResponse.json({ error: 'Clínica no encontrada' }, { status: 404 });

    const buffer    = Buffer.from(await file.arrayBuffer());
    const resultado = await ImportService.procesarArchivo(buffer, tenant.schema_name, tipo);

    return NextResponse.json(resultado);

  } catch (err) {
    Sentry.captureException(err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
