import { dbQuery } from '@/lib/db';
import { enviarWhatsApp } from '@/lib/twilio';
import { enviarEmail } from '@/lib/resend';
import { CitasService } from './citas.service';

export async function procesarRecordatorios() {
  const { rows: tenants } = await dbQuery(
    `SELECT id, schema_name, nombre FROM tenants WHERE activo = true AND plan != 'trial'`
  );

  for (const tenant of tenants) {
    const citas = await CitasService.getCitasConRecordatorioPendiente(tenant.schema_name);

    for (const cita of citas) {
      const horasHasta = Math.round(
        (new Date(cita.fecha_hora).getTime() - Date.now()) / 3_600_000
      );
      const tipo  = horasHasta > 3 ? '24h' : '2h';
      const campo = tipo === '24h' ? 'recordatorio_24h' : 'recordatorio_2h';

      const fecha = new Date(cita.fecha_hora).toLocaleDateString('es-ES', {
        weekday: 'long', day: 'numeric', month: 'long',
      });
      const hora = new Date(cita.fecha_hora).toLocaleTimeString('es-ES', {
        hour: '2-digit', minute: '2-digit',
      });

      const msg = `Hola ${cita.paciente_nombre.split(' ')[0]}, te recordamos tu cita en ${tenant.nombre} el ${fecha} a las ${hora}. Responde CANCELAR si no puedes asistir.`;

      try {
        if (cita.telefono) await enviarWhatsApp(cita.telefono, msg);
        if (cita.email)    await enviarEmail({
          to:      cita.email,
          subject: `Recordatorio de cita — ${tenant.nombre}`,
          html:    `<p>${msg}</p>`,
        });

        await dbQuery(
          `SET search_path TO "${tenant.schema_name}"; UPDATE citas SET ${campo} = true WHERE id = $1`,
          [cita.id]
        );
      } catch (err) {
        console.error(`Error recordatorio cita ${cita.id}:`, err);
      }
    }
  }
}
