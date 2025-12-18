import nodemailer from "nodemailer";

const SMTP_HOST = process.env.SMTP_HOST!;
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER!;
const SMTP_PASS = process.env.SMTP_PASS!;
const MAIL_FROM = process.env.MAIL_FROM || SMTP_USER;

export const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_PORT === 465,
  auth: { user: SMTP_USER, pass: SMTP_PASS },
});

transporter
  .verify()
  .then(() => console.log("✅ SMTP listo"))
  .catch((err) => console.error("❌ SMTP error:", err));

export async function sendResetPasswordEmail(to: string, resetLink: string) {
  await transporter.sendMail({
    from: MAIL_FROM,
    to,
    subject: "Recuperación de contraseña",
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.4">
        <h2>Recuperación de contraseña</h2>
        <p>Haz clic en este enlace para restablecer tu contraseña:</p>
        <p><a href="${resetLink}">Restablecer contraseña</a></p>
        <p>Si no solicitaste esto, ignora este correo.</p>
      </div>
    `,
  });
}
