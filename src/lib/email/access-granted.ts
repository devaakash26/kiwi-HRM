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

export interface AccessGrantedEmailPayload {
  to: string;
  name: string;
  companyName: string;
  loginUrl: string;
}

export async function sendAccessGrantedEmail(payload: AccessGrantedEmailPayload) {
  const { to, name, companyName, loginUrl } = payload;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>You're in! — KiwiHR</title>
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
                      You're in, ${name}! 🎉
                    </h1>
                    <p style="margin:10px 0 0;color:rgba(255,255,255,0.85);font-size:15px;">
                      Your account now has access to <strong>${companyName}</strong> on KiwiHR.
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
                Good news — your Kiwi HR Admin has linked your account to <strong>${companyName}</strong>. You can now sign in and access your dashboard, attendance, payroll and everything else your team uses on KiwiHR.
              </p>

              <table cellpadding="0" cellspacing="0" style="margin-bottom:8px;">
                <tr>
                  <td style="background:#4f46e5;border-radius:10px;">
                    <a href="${loginUrl}" style="display:inline-block;padding:14px 36px;color:#fff;text-decoration:none;font-size:15px;font-weight:600;letter-spacing:0.2px;">
                      Go to your dashboard →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb;padding:24px 48px;border-top:1px solid #f3f4f6;">
              <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;">
                © ${new Date().getFullYear()} KiwiHR · This email was sent by your KiwiHR Super Admin. If you believe this was a mistake, please ignore this email.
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
    subject: `🎉 You now have access to ${companyName} on KiwiHR`,
    html,
  });
}
