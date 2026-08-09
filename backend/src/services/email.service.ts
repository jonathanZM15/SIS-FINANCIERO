import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendResetEmail(to: string, resetLink: string) {
  if (!process.env.SMTP_PASS) {
    console.warn('⚠️ SMTP_PASS no está configurado, simulando envío de correo de recuperación.');
    console.log(`Link de recuperación para ${to}: ${resetLink}`);
    return;
  }

  await transporter.sendMail({
    from: `"Sistema Financiero" <${process.env.SMTP_USER}>`,
    to,
    subject: 'Recuperación de contraseña',
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #334155;">
        <h2 style="color: #0f172a; margin-bottom: 24px;">Recuperación de contraseña</h2>
        <p style="font-size: 16px; line-height: 1.5; margin-bottom: 24px;">Has solicitado restablecer tu contraseña. Haz clic en el botón a continuación para crear una nueva:</p>
        <a href="${resetLink}" style="background-color: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; display: inline-block; font-weight: 500; font-size: 16px;">Restablecer contraseña</a>
        <p style="font-size: 14px; color: #64748b; margin-top: 32px; line-height: 1.5;">Si no fuiste tú, puedes ignorar este correo. El enlace caducará en 30 minutos.</p>
      </div>
    `,
  });
}

export async function sendWelcomeEmail(to: string, nombre: string) {
  if (!process.env.SMTP_PASS) {
    console.warn('⚠️ SMTP_PASS no está configurado, simulando envío de correo de bienvenida.');
    return;
  }

  const loginLink = process.env.FRONTEND_URL || 'http://localhost:5173/login';

  await transporter.sendMail({
    from: `"Sistema Financiero" <${process.env.SMTP_USER}>`,
    to,
    subject: '¡Bienvenido al Sistema Financiero!',
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #334155;">
        <h2 style="color: #0f172a; margin-bottom: 24px;">¡Hola ${nombre}!</h2>
        <p style="font-size: 16px; line-height: 1.5; margin-bottom: 16px;">Bienvenido a tu nuevo Sistema Financiero personal.</p>
        <p style="font-size: 16px; line-height: 1.5; margin-bottom: 32px;">Estamos emocionados de que empieces a tomar el control de tus finanzas con nosotros.</p>
        <a href="${loginLink}" style="background-color: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; display: inline-block; font-weight: 500; font-size: 16px;">Comenzar ahora</a>
        <p style="font-size: 14px; color: #64748b; margin-top: 32px;">¡Mucho éxito!</p>
      </div>
    `,
  });
}

export async function sendLoanSummaryEmail(to: string, nombre: string, loans: any[]) {
  if (!process.env.SMTP_PASS) {
    console.warn('⚠️ SMTP_PASS no está configurado, simulando envío de correo de resumen de préstamos.');
    return;
  }

  const loansHtml = loans.length > 0 
    ? loans.map(l => `
        <li style="margin-bottom: 10px;">
          <strong>${l.persona}</strong>: 
          Deuda total: $${Number(l.monto).toFixed(2)} | 
          Pagado: $${Number(l.monto_pagado).toFixed(2)} | 
          Restante: $${(Number(l.monto) - Number(l.monto_pagado)).toFixed(2)}
          <br/>
          <small>Dirección: ${l.direccion === 'dado' ? 'Te deben' : 'Tú debes'}</small>
        </li>
      `).join('')
    : '<p>No tienes préstamos pendientes en este momento.</p>';

  await transporter.sendMail({
    from: `"Sistema Financiero" <${process.env.SMTP_USER}>`,
    to,
    subject: 'Tu Resumen de Préstamos',
    html: `
      <h2>Resumen de Préstamos para ${nombre}</h2>
      <p>Aquí tienes el estado actual de tus préstamos pendientes:</p>
      <ul>
        ${loansHtml}
      </ul>
      <p>Este es un correo generado automáticamente desde tu Sistema Financiero.</p>
    `,
  });
}
