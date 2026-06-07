import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export interface VerificationEmailPayload {
  to: string;
  name: string;
  otp: string;
}

export async function sendVerificationEmail(payload: VerificationEmailPayload) {
  const { to, name, otp } = payload;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your email — KiwiHR</title>
</head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#4f46e5 0%,#6366f1 100%);padding:40px 48px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <span style="display:inline-flex;align-items:center;gap:8px;">
                      <span style="background:#fff;color:#4f46e5;font-weight:800;font-size:18px;padding:6px 14px;border-radius:8px;letter-spacing:-0.5px;">kiwi<span style="color:#6366f1">HR</span></span>
                    </span>
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:28px;">
                    <h1 style="margin:0;color:#fff;font-size:28px;font-weight:700;line-height:1.3;">
                      Verify your email
                    </h1>
                    <p style="margin:10px 0 0;color:rgba(255,255,255,0.85);font-size:15px;">
                      One quick step to activate your KiwiHR account.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 48px;">

              <p style="margin:0 0 24px;color:#374151;font-size:15px;line-height:1.7;">
                Hi <strong>${name}</strong>,<br/><br/>
                Thanks for signing up on KiwiHR. Enter the verification code below to confirm this is your email address.
              </p>

              <!-- OTP box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9ff;border:1px solid #e0e7ff;border-radius:12px;margin-bottom:32px;">
                <tr>
                  <td style="padding:28px;text-align:center;">
                    <p style="margin:0 0 14px;color:#4f46e5;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.8px;">Your verification code</p>
                    <span style="display:inline-block;background:#fff;border:1px solid #d1d5db;border-radius:10px;padding:14px 28px;font-size:32px;font-weight:800;letter-spacing:10px;color:#111827;">${otp}</span>
                  </td>
                </tr>
              </table>

              <!-- Notice -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <p style="margin:0;color:#92400e;font-size:13px;line-height:1.6;">
                      ⏳ This code expires in <strong>10 minutes</strong>. Didn't request this? You can safely ignore this email.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:0;color:#6b7280;font-size:14px;line-height:1.7;">
                Need a new code? Just hit "Resend code" on the verification page and we'll send a fresh one.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb;padding:24px 48px;border-top:1px solid #f3f4f6;">
              <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;">
                © ${new Date().getFullYear()} KiwiHR · This email was sent because someone signed up with this address. If that wasn't you, please ignore it.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  await transporter.sendMail({
    from: `"KiwiHR" <${process.env.SMTP_USER}>`,
    to,
    subject: `${otp} is your KiwiHR verification code`,
    html,
  });
}
