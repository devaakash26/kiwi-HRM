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

interface ReportNotificationPayload {
  to: string;
  hrName: string;
  candidateName: string;
  score: number;
  verdict: string;
  portalUrl: string;
}

function scoreColors(score: number) {
  if (score >= 70) return { bg: "#f0fdf4", text: "#166534", border: "#bbf7d0" };
  if (score >= 50) return { bg: "#fffbeb", text: "#92400e", border: "#fde68a" };
  return { bg: "#fff1f2", text: "#9f1239", border: "#fecdd3" };
}

export async function sendResumeReportNotification(payload: ReportNotificationPayload) {
  const { to, hrName, candidateName, score, verdict, portalUrl } = payload;
  const col = scoreColors(score);
  const year = new Date().getFullYear();

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Resume Analysis Ready</title>
</head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:'Segoe UI',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:48px 0;">
  <tr><td align="center">
    <table width="540" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 24px rgba(0,0,0,0.07);">

      <!-- Header -->
      <tr>
        <td style="background:#07070e;padding:26px 40px;">
          <span style="background:#fff;color:#07070e;font-weight:800;font-size:15px;padding:4px 12px;border-radius:6px;letter-spacing:-0.4px;display:inline-block;">kiwi<span style="color:#7c5cf6">HR</span></span>
          <span style="margin-left:12px;color:rgba(255,255,255,0.25);font-size:11px;text-transform:uppercase;letter-spacing:1.5px;vertical-align:middle;">AI Resume Checker</span>
        </td>
      </tr>

      <!-- Body -->
      <tr>
        <td style="padding:36px 40px 28px;">

          <p style="margin:0 0 6px;font-size:23px;font-weight:700;color:#111827;line-height:1.25;">
            Hey ${hrName}, your report is ready.
          </p>
          <p style="margin:0 0 28px;font-size:14px;color:#6b7280;line-height:1.65;">
            The AI resume analysis for <strong style="color:#111827;">${candidateName}</strong> has completed. Here's a quick summary — open your portal to view the full breakdown and download the PDF.
          </p>

          <!-- Score card -->
          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f1f3f5;border-radius:12px;overflow:hidden;margin-bottom:28px;">
            <tr>
              <td style="width:50%;padding:22px 28px;border-right:1px solid #f3f4f6;vertical-align:middle;">
                <p style="margin:0;font-size:40px;font-weight:800;color:#111827;line-height:1;">${score}<span style="font-size:13px;font-weight:400;color:#9ca3af;">&nbsp;/100</span></p>
                <p style="margin:6px 0 0;font-size:10.5px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;">Trust Score</p>
              </td>
              <td style="width:50%;padding:22px 28px;vertical-align:middle;">
                <span style="display:inline-block;background:${col.bg};color:${col.text};border:1px solid ${col.border};border-radius:20px;padding:5px 14px;font-size:12.5px;font-weight:700;">${verdict}</span>
                <p style="margin:8px 0 0;font-size:13px;color:#374151;font-weight:500;">${candidateName}</p>
              </td>
            </tr>
          </table>

          <!-- CTA -->
          <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
            <tr>
              <td style="background:#111;border-radius:8px;">
                <a href="${portalUrl}" style="display:inline-block;padding:13px 30px;color:#fff;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.1px;">
                  View Full Report &amp; Download PDF →
                </a>
              </td>
            </tr>
          </table>

          <p style="margin:0;font-size:13px;color:#9ca3af;line-height:1.65;">
            The report includes the candidate's trust score, strengths, areas of concern, skills match, and a full recruiter recommendation — all in one place.
          </p>

        </td>
      </tr>

      <!-- Footer -->
      <tr>
        <td style="padding:20px 40px;background:#f9fafb;border-top:1px solid #f3f4f6;">
          <p style="margin:0;font-size:12px;color:#9ca3af;line-height:1.6;">
            © ${year} KiwiHR &middot; This is an automated notification sent when your AI resume analysis completed. If you did not request this, please ignore.
          </p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;

  await transporter.sendMail({
    from: `"KiwiHR" <${process.env.SMTP_USER}>`,
    to,
    subject: `Resume analysis ready — ${candidateName} (${score}/100 · ${verdict})`,
    html,
  });
}
