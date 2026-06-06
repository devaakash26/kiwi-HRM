import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { sendResumeReportNotification } from "@/lib/email/resume-report";

interface AnalysisReport {
  trustScore: number;
  verdict: string;
  candidateName: string;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const { report } = body as { report: AnalysisReport };

    if (!report || typeof report !== "object")
      return NextResponse.json({ error: "Report data is required." }, { status: 400 });

    const hrEmail = session.user.email;
    if (!hrEmail)
      return NextResponse.json({ error: "No email address found for this account." }, { status: 400 });

    await sendResumeReportNotification({
      to: hrEmail,
      hrName: session.user.name ?? "HR Team",
      candidateName: report.candidateName,
      score: report.trustScore,
      verdict: report.verdict,
      portalUrl: `${process.env.NEXTAUTH_URL ?? "http://localhost:4000"}/dashboard/ai-resume`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[ai-resume/send-report] Error:", msg);
    return NextResponse.json({ error: "Failed to send email.", detail: msg }, { status: 500 });
  }
}
