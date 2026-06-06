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

export interface OnboardHREmailPayload {
  to: string;
  hrName: string;
  companyName: string;
  tempPassword: string;
  loginUrl: string;
}

export async function sendOnboardHREmail(payload: OnboardHREmailPayload) {
  const { to, hrName, companyName, tempPassword, loginUrl } = payload;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to KiwiHR</title>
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
                      Welcome aboard, ${hrName}! 🎉
                    </h1>
                    <p style="margin:10px 0 0;color:rgba(255,255,255,0.85);font-size:15px;">
                      Your HR admin account for <strong>${companyName}</strong> is ready.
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
                Hi <strong>${hrName}</strong>,<br/><br/>
                You've been onboarded as the <strong>HR Administrator</strong> for <strong>${companyName}</strong> on KiwiHR. Your platform is set up and ready to go. You can now start managing your team, tracking attendance, and running payroll — all from one place.
              </p>

              <!-- Credentials box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9ff;border:1px solid #e0e7ff;border-radius:12px;margin-bottom:32px;">
                <tr>
                  <td style="padding:24px 28px;">
                    <p style="margin:0 0 16px;color:#4f46e5;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.8px;">Your Login Credentials</p>
                    <table cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:6px 0;color:#6b7280;font-size:14px;width:110px;">Email</td>
                        <td style="padding:6px 0;color:#111827;font-size:14px;font-weight:600;">${to}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;color:#6b7280;font-size:14px;">Password</td>
                        <td style="padding:6px 0;">
                          <code style="background:#fff;border:1px solid #d1d5db;border-radius:6px;padding:3px 10px;font-size:14px;font-weight:700;color:#111827;letter-spacing:1px;">${tempPassword}</code>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- CTA -->
              <table cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                <tr>
                  <td style="background:#4f46e5;border-radius:10px;">
                    <a href="${loginUrl}" style="display:inline-block;padding:14px 36px;color:#fff;text-decoration:none;font-size:15px;font-weight:600;letter-spacing:0.2px;">
                      Sign in to your account →
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Warning -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <p style="margin:0;color:#92400e;font-size:13px;line-height:1.6;">
                      ⚠️ <strong>Security notice:</strong> Please change your password immediately after your first login. This temporary password will expire in 48 hours.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:0;color:#6b7280;font-size:14px;line-height:1.7;">
                If you have any questions or need help getting started, reply to this email — we're here to help.
              </p>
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
    subject: `🎉 You're onboarded! Welcome to KiwiHR — ${companyName}`,
    html,
  });
}
