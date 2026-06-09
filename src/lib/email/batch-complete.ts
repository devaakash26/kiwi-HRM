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

interface TopCandidate {
  name: string;
  score: number;
  verdict: string;
}

interface BatchCompletePayload {
  to: string;
  hrName: string;
  batchTitle: string;
  totalAnalyzed: number;
  completedCount: number;
  failedCount: number;
  topCandidates: TopCandidate[];
  portalUrl: string;
}

function scoreColors(score: number) {
  if (score >= 70) return { bg: "#f0fdf4", text: "#166534", border: "#bbf7d0" };
  if (score >= 50) return { bg: "#fffbeb", text: "#92400e", border: "#fde68a" };
  return { bg: "#fff1f2", text: "#9f1239", border: "#fecdd3" };
}

function buildCandidateRow(c: TopCandidate, rank: number): string {
  const col = scoreColors(c.score);
  return `
    <tr>
      <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;font-size:13px;color:#6b7280;text-align:center;">${rank}</td>
      <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;font-size:13px;color:#111827;font-weight:600;">${c.name}</td>
      <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;font-size:13px;font-weight:700;color:#111827;text-align:center;">${c.score}<span style="font-size:10px;font-weight:400;color:#9ca3af;">/100</span></td>
      <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;text-align:center;">
        <span style="display:inline-block;background:${col.bg};color:${col.text};border:1px solid ${col.border};border-radius:20px;padding:3px 10px;font-size:11px;font-weight:700;">${c.verdict}</span>
      </td>
    </tr>`;
}

export async function sendBatchCompleteNotification(payload: BatchCompletePayload) {
  const { to, hrName, batchTitle, totalAnalyzed, completedCount, failedCount, topCandidates, portalUrl } = payload;
  const year = new Date().getFullYear();

  const candidateRows = topCandidates.map((c, i) => buildCandidateRow(c, i + 1)).join("");

  const topCandidatesSection =
    topCandidates.length > 0
      ? `
          <!-- Top candidates -->
          <p style="margin:0 0 12px;font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;font-weight:600;">Top Candidates</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f1f3f5;border-radius:12px;overflow:hidden;margin-bottom:28px;">
            <tr style="background:#f9fafb;">
              <th style="padding:10px 16px;font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;text-align:center;font-weight:600;border-bottom:1px solid #f3f4f6;">#</th>
              <th style="padding:10px 16px;font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;text-align:left;font-weight:600;border-bottom:1px solid #f3f4f6;">Candidate</th>
              <th style="padding:10px 16px;font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;text-align:center;font-weight:600;border-bottom:1px solid #f3f4f6;">Score</th>
              <th style="padding:10px 16px;font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;text-align:center;font-weight:600;border-bottom:1px solid #f3f4f6;">Verdict</th>
            </tr>
            ${candidateRows}
          </table>`
      : "";

  const failedNote =
    failedCount > 0
      ? `<p style="margin:0 0 28px;font-size:13px;color:#9f1239;line-height:1.65;">⚠ ${failedCount} resume${failedCount > 1 ? "s" : ""} could not be analyzed. Open the portal for details.</p>`
      : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Batch Analysis Complete</title>
</head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:'Segoe UI',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:48px 0;">
  <tr><td align="center">
    <table width="540" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 24px rgba(0,0,0,0.07);">

      <!-- Header -->
      <tr>
        <td style="background:#07070e;padding:26px 40px;">
          <span style="background:#fff;color:#07070e;font-weight:800;font-size:15px;padding:4px 12px;border-radius:6px;letter-spacing:-0.4px;display:inline-block;">kiwi<span style="color:#7c5cf6">HR</span></span>
          <span style="margin-left:12px;color:rgba(255,255,255,0.25);font-size:11px;text-transform:uppercase;letter-spacing:1.5px;vertical-align:middle;">Bulk Resume Analysis</span>
        </td>
      </tr>

      <!-- Body -->
      <tr>
        <td style="padding:36px 40px 28px;">

          <p style="margin:0 0 6px;font-size:23px;font-weight:700;color:#111827;line-height:1.25;">
            Hey ${hrName}, your batch analysis is complete.
          </p>
          <p style="margin:0 0 28px;font-size:14px;color:#6b7280;line-height:1.65;">
            The bulk resume analysis for <strong style="color:#111827;">${batchTitle}</strong> has finished processing. Here's a quick overview.
          </p>

          <!-- Stats row -->
          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f1f3f5;border-radius:12px;overflow:hidden;margin-bottom:28px;">
            <tr>
              <td style="width:33%;padding:22px 20px;border-right:1px solid #f3f4f6;text-align:center;vertical-align:middle;">
                <p style="margin:0;font-size:32px;font-weight:800;color:#111827;line-height:1;">${totalAnalyzed}</p>
                <p style="margin:6px 0 0;font-size:10.5px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;">Total Resumes</p>
              </td>
              <td style="width:33%;padding:22px 20px;border-right:1px solid #f3f4f6;text-align:center;vertical-align:middle;">
                <p style="margin:0;font-size:32px;font-weight:800;color:#166534;line-height:1;">${completedCount}</p>
                <p style="margin:6px 0 0;font-size:10.5px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;">Analyzed</p>
              </td>
              <td style="width:34%;padding:22px 20px;text-align:center;vertical-align:middle;">
                <p style="margin:0;font-size:32px;font-weight:800;color:${failedCount > 0 ? "#9f1239" : "#111827"};line-height:1;">${failedCount}</p>
                <p style="margin:6px 0 0;font-size:10.5px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;">Failed</p>
              </td>
            </tr>
          </table>

          ${topCandidatesSection}

          ${failedNote}

          <!-- CTA -->
          <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
            <tr>
              <td style="background:#111;border-radius:8px;">
                <a href="${portalUrl}" style="display:inline-block;padding:13px 30px;color:#fff;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.1px;">
                  View Full Results &amp; Export CSV →
                </a>
              </td>
            </tr>
          </table>

          <p style="margin:0;font-size:13px;color:#9ca3af;line-height:1.65;">
            You can view all candidate scores, download individual reports, or export the full results as a CSV from your portal.
          </p>

        </td>
      </tr>

      <!-- Footer -->
      <tr>
        <td style="padding:20px 40px;background:#f9fafb;border-top:1px solid #f3f4f6;">
          <p style="margin:0;font-size:12px;color:#9ca3af;line-height:1.6;">
            © ${year} KiwiHR &middot; This is an automated notification sent when your bulk resume analysis completed. If you did not request this, please ignore.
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
    subject: `Batch analysis complete — ${batchTitle} (${completedCount}/${totalAnalyzed} analyzed)`,
    html,
  });
}
