import twilio from 'twilio';

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

export async function enviarWhatsApp(telefono: string, mensaje: string) {
  const numLimpio = telefono.replace(/[\s\-().]/g, '').replace(/^(0034|34)/, '');
  await client.messages.create({
    from: process.env.TWILIO_WHATSAPP_FROM!,
    to:   `whatsapp:+34${numLimpio}`,
    body: mensaje,
  });
}
