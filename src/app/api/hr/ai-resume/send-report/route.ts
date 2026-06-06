import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import nodemailer from "nodemailer";

interface SkillMatch {
  skill: string;
  matched: boolean;
  note: string;
}

interface AnalysisReport {
  trustScore: number;
  verdict: string;
  candidateName: string;
  candidateEmail: string | null;
  candidatePhone: string | null;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  skillsMatch: SkillMatch[];
  experience: string;
  education: string;
  recommendation: string;
}

function scoreColor(score: number) {
  if (score >= 70) return { bg: "#f0fdf4", text: "#166534", border: "#bbf7d0", dot: "#4ade80" };
  if (score >= 50) return { bg: "#fffbeb", text: "#92400e", border: "#fde68a", dot: "#fbbf24" };
  return { bg: "#fff1f2", text: "#9f1239", border: "#fecdd3", dot: "#f87171" };
}

function buildEmailHtml(report: AnalysisReport, jdRole: string, hrName: string): string {
  const col = scoreColor(report.trustScore);
  const matchedCount = report.skillsMatch.filter((s) => s.matched).length;
  const year = new Date().getFullYear();

  const strengthRows = report.strengths
    .map((s) => `<tr><td style="padding:7px 0;border-bottom:1px solid #f3f4f6;vertical-align:top;"><span style="display:inline-block;width:18px;height:18px;border-radius:50%;background:#f0fdf4;color:#16a34a;font-size:11px;font-weight:700;text-align:center;line-height:18px;margin-right:10px;flex-shrink:0;">✓</span><span style="font-size:13.5px;color:#374151;line-height:1.6;">${s}</span></td></tr>`)
    .join("");

  const weaknessRows = report.weaknesses
    .map((w) => `<tr><td style="padding:7px 0;border-bottom:1px solid #f3f4f6;vertical-align:top;"><span style="display:inline-block;width:18px;height:18px;border-radius:50%;background:#fff1f2;color:#dc2626;font-size:11px;font-weight:700;text-align:center;line-height:18px;margin-right:10px;flex-shrink:0;">✕</span><span style="font-size:13.5px;color:#374151;line-height:1.6;">${w}</span></td></tr>`)
    .join("");

  const skillRows = report.skillsMatch
    .map(
      (s) => `
      <tr style="border-bottom:1px solid #f3f4f6;">
        <td style="padding:9px 12px;font-size:13px;font-weight:600;color:#1f2937;">${s.skill}</td>
        <td style="padding:9px 12px;text-align:center;">
          <span style="display:inline-block;width:22px;height:22px;border-radius:50%;background:${s.matched ? "#f0fdf4" : "#f9fafb"};color:${s.matched ? "#16a34a" : "#9ca3af"};font-size:11px;font-weight:700;text-align:center;line-height:22px;">${s.matched ? "✓" : "✕"}</span>
        </td>
        <td style="padding:9px 12px;font-size:12.5px;color:#6b7280;line-height:1.5;">${s.note}</td>
      </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>AI Resume Analysis Report — ${report.candidateName}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:'Segoe UI',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:40px 0;">
  <tr><td align="center">
    <table width="640" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,0.09);">

      <!-- HEADER -->
      <tr>
        <td style="background:#07070e;padding:36px 48px 32px;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td>
                <span style="background:#fff;color:#07070e;font-weight:800;font-size:17px;padding:5px 13px;border-radius:7px;letter-spacing:-0.5px;display:inline-block;">kiwi<span style="color:#7c5cf6">HR</span></span>
                <span style="margin-left:12px;color:rgba(255,255,255,0.3);font-size:12px;text-transform:uppercase;letter-spacing:1.5px;">AI Resume Analysis</span>
              </td>
            </tr>
            <tr><td style="padding-top:28px;">
              <h1 style="margin:0;color:#fff;font-size:24px;font-weight:700;line-height:1.3;">${report.candidateName}</h1>
              <p style="margin:6px 0 0;color:rgba(255,255,255,0.4);font-size:13px;">Evaluated for <strong style="color:rgba(255,255,255,0.75);">${jdRole || "the position"}</strong></p>
            </td></tr>
            <tr><td style="padding-top:20px;">
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:16px;">
                    <div style="width:64px;height:64px;border-radius:50%;background:${col.dot}22;border:3px solid ${col.dot};display:flex;align-items:center;justify-content:center;text-align:center;">
                      <span style="display:block;color:#fff;font-size:22px;font-weight:800;line-height:64px;width:64px;text-align:center;">${report.trustScore}</span>
                    </div>
                  </td>
                  <td style="vertical-align:middle;">
                    <span style="display:inline-block;background:${col.bg};color:${col.text};border:1px solid ${col.border};border-radius:20px;padding:5px 14px;font-size:12px;font-weight:700;">${report.verdict}</span>
                    <p style="margin:6px 0 0;color:rgba(255,255,255,0.3);font-size:12px;">${matchedCount} of ${report.skillsMatch.length} required skills matched</p>
                  </td>
                </tr>
              </table>
            </td></tr>
          </table>
        </td>
      </tr>

      <!-- GREETING -->
      <tr>
        <td style="padding:32px 48px 24px;border-bottom:1px solid #f3f4f6;">
          <p style="margin:0;color:#374151;font-size:14.5px;line-height:1.75;">
            Hi <strong>${hrName}</strong>,<br/><br/>
            Your AI resume analysis for <strong>${report.candidateName}</strong> is complete. Below is the full breakdown of the candidate's fit for the role.
          </p>
        </td>
      </tr>

      <!-- STATS ROW -->
      <tr>
        <td style="padding:0;background:#fafafa;border-bottom:1px solid #f3f4f6;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="width:33%;text-align:center;padding:20px 0;border-right:1px solid #f3f4f6;">
                <p style="margin:0;font-size:24px;font-weight:800;color:#111827;">${report.trustScore}<span style="font-size:12px;font-weight:400;color:#9ca3af;">/100</span></p>
                <p style="margin:4px 0 0;font-size:11px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;">Trust Score</p>
              </td>
              <td style="width:33%;text-align:center;padding:20px 0;border-right:1px solid #f3f4f6;">
                <p style="margin:0;font-size:24px;font-weight:800;color:#111827;">${matchedCount}<span style="font-size:12px;font-weight:400;color:#9ca3af;">/${report.skillsMatch.length}</span></p>
                <p style="margin:4px 0 0;font-size:11px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;">Skills Matched</p>
              </td>
              <td style="width:33%;text-align:center;padding:20px 0;">
                <p style="margin:0;font-size:24px;font-weight:800;color:#111827;">${report.strengths.length}</p>
                <p style="margin:4px 0 0;font-size:11px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;">Strengths Found</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- CANDIDATE INFO -->
      <tr>
        <td style="padding:28px 48px;border-bottom:1px solid #f3f4f6;">
          <p style="margin:0 0 14px;font-size:10.5px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:1.2px;">Candidate Information</p>
          <table cellpadding="0" cellspacing="0">
            ${report.candidateEmail ? `<tr><td style="padding:4px 0;color:#6b7280;font-size:13px;width:90px;">Email</td><td style="padding:4px 0;font-size:13px;font-weight:600;color:#111827;">${report.candidateEmail}</td></tr>` : ""}
            ${report.candidatePhone ? `<tr><td style="padding:4px 0;color:#6b7280;font-size:13px;">Phone</td><td style="padding:4px 0;font-size:13px;font-weight:600;color:#111827;">${report.candidatePhone}</td></tr>` : ""}
            <tr><td style="padding:4px 0;color:#6b7280;font-size:13px;">Experience</td><td style="padding:4px 0;font-size:13px;color:#374151;">${report.experience || "—"}</td></tr>
            <tr><td style="padding:4px 0;color:#6b7280;font-size:13px;">Education</td><td style="padding:4px 0;font-size:13px;color:#374151;">${report.education || "—"}</td></tr>
          </table>
        </td>
      </tr>

      <!-- SUMMARY -->
      <tr>
        <td style="padding:28px 48px;border-bottom:1px solid #f3f4f6;">
          <p style="margin:0 0 10px;font-size:10.5px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:1.2px;">Profile Summary</p>
          <p style="margin:0;font-size:13.5px;color:#4b5563;line-height:1.75;">${report.summary}</p>
        </td>
      </tr>

      <!-- STRENGTHS -->
      <tr>
        <td style="padding:28px 48px;border-bottom:1px solid #f3f4f6;">
          <p style="margin:0 0 12px;font-size:10.5px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:1.2px;">Strengths</p>
          <table width="100%" cellpadding="0" cellspacing="0">
            ${strengthRows}
          </table>
        </td>
      </tr>

      <!-- WEAKNESSES -->
      <tr>
        <td style="padding:28px 48px;border-bottom:1px solid #f3f4f6;">
          <p style="margin:0 0 12px;font-size:10.5px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:1.2px;">Areas of Concern</p>
          <table width="100%" cellpadding="0" cellspacing="0">
            ${weaknessRows}
          </table>
        </td>
      </tr>

      <!-- SKILLS MATCH -->
      <tr>
        <td style="padding:28px 48px;border-bottom:1px solid #f3f4f6;">
          <p style="margin:0 0 14px;font-size:10.5px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:1.2px;">Skills Match — ${matchedCount}/${report.skillsMatch.length}</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f3f4f6;border-radius:10px;overflow:hidden;">
            <thead>
              <tr style="background:#fafafa;">
                <th style="padding:9px 12px;text-align:left;font-size:10.5px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;">Skill</th>
                <th style="padding:9px 12px;text-align:center;font-size:10.5px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;width:70px;">Status</th>
                <th style="padding:9px 12px;text-align:left;font-size:10.5px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;">Assessment</th>
              </tr>
            </thead>
            <tbody>${skillRows}</tbody>
          </table>
        </td>
      </tr>

      <!-- RECOMMENDATION -->
      <tr>
        <td style="padding:28px 48px;border-bottom:1px solid #f3f4f6;">
          <p style="margin:0 0 10px;font-size:10.5px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:1.2px;">Recruiter Recommendation</p>
          <div style="background:#fafafa;border:1px solid #f1f3f5;border-radius:10px;padding:18px 22px;">
            <p style="margin:0;font-size:13.5px;color:#4b5563;line-height:1.75;">${report.recommendation}</p>
          </div>
        </td>
      </tr>

      <!-- FOOTER -->
      <tr>
        <td style="padding:24px 48px;background:#f9fafb;border-top:1px solid #f3f4f6;">
          <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;">
            © ${year} KiwiHR · This report was generated by the AI Resume Checker and sent to you as the HR administrator. The analysis is AI-assisted and should be used as one of several evaluation tools.
          </p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const { report, jdRole } = body as { report: AnalysisReport; jdRole: string };

    if (!report || typeof report !== "object")
      return NextResponse.json({ error: "Report data is required." }, { status: 400 });

    const hrEmail = session.user.email;
    const hrName = session.user.name ?? "HR Team";

    if (!hrEmail)
      return NextResponse.json({ error: "No email address found for this account." }, { status: 400 });

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const html = buildEmailHtml(report, jdRole, hrName);

    await transporter.sendMail({
      from: `"KiwiHR" <${process.env.SMTP_USER}>`,
      to: hrEmail,
      subject: `Resume Analysis: ${report.candidateName} — ${report.verdict} (${report.trustScore}/100)`,
      html,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[ai-resume/send-report] Error:", msg);
    return NextResponse.json({ error: "Failed to send email.", detail: msg }, { status: 500 });
  }
}
