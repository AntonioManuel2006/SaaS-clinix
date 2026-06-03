import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function enviarEmail(opts: {
  to: string;
  subject: string;
  html: string;
}) {
  await resend.emails.send({
    from:    process.env.EMAIL_FROM!,
    replyTo: process.env.EMAIL_REPLY_TO,
    to:      opts.to,
    subject: opts.subject,
    html:    opts.html,
  });
}
