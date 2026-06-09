import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { sendResumeReportNotification } from "@/lib/email/resume-report";
import { getDataSource } from "@/lib/db/data-source";
import { AiResumeEvaluation } from "@/lib/db/entities/AiResumeEvaluation";
import { User } from "@/lib/db/entities/User";
import {
  type JobDescription,
  extractPdfText,
  buildManualPrompt,
  buildJDFilePrompt,
  runAnalysis,
} from "@/lib/ai-resume/analysis";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { resumeUrl, jdFileUrl, jd } = body as {
      resumeUrl: string;
      jdFileUrl?: string | null;
      jd: JobDescription;
    };

    if (!resumeUrl || typeof resumeUrl !== "string")
      return NextResponse.json({ error: "'resumeUrl' is required." }, { status: 400 });

    const hasJDFile = !!jdFileUrl && typeof jdFileUrl === "string";

    if (!hasJDFile) {
      if (!jd || typeof jd !== "object")
        return NextResponse.json({ error: "'jd' object is required." }, { status: 400 });
      if (!jd.role || typeof jd.role !== "string")
        return NextResponse.json({ error: "'jd.role' is required." }, { status: 400 });
      if (!Array.isArray(jd.skills) || jd.skills.length === 0)
        return NextResponse.json({ error: "'jd.skills' must be a non-empty array." }, { status: 400 });
    }

    // Extract text from resume (and JD file, if provided) in parallel
    const [resumeText, jdText] = await Promise.all([
      extractPdfText(resumeUrl),
      hasJDFile ? extractPdfText(jdFileUrl!) : Promise.resolve(null),
    ]);
    if (!resumeText)
      return NextResponse.json({ error: "Could not extract text from the resume PDF." }, { status: 400 });
    if (hasJDFile && !jdText)
      return NextResponse.json({ error: "Could not extract text from the JD PDF." }, { status: 400 });

    const prompt = hasJDFile ? buildJDFilePrompt(jdText!, resumeText) : buildManualPrompt(jd, resumeText);

    let report;
    try {
      report = await runAnalysis(prompt);
    } catch (e) {
      console.error("[ai-resume/analyze] Analysis failed:", e);
      return NextResponse.json({ error: "AI service error. Please try again." }, { status: 502 });
    }

    // Persist the evaluation so the report is viewable later via permalink
    let evaluationId: string | null = null;
    try {
      const ds = await getDataSource();
      const dbUser = await ds.getRepository(User).findOne({ where: { id: session.user.id } });
      const evaluation = ds.getRepository(AiResumeEvaluation).create({
        resumeUrl,
        jdUrl: hasJDFile ? jdFileUrl! : null,
        jdRole: hasJDFile ? null : (jd?.role ?? null),
        creatorId: session.user.id,
        companyId: dbUser?.companyId ?? null,
        reportData: report as unknown as object,
      });
      const saved = await ds.getRepository(AiResumeEvaluation).save(evaluation);
      evaluationId = saved.id;
    } catch (e) {
      console.error("[ai-resume/analyze] Failed to save evaluation:", e);
    }

    // Fire-and-forget: notify HR by email with a direct link to the persisted report
    if (session.user.email) {
      const base = process.env.AUTH_URL ?? "http://localhost:4000";
      const portalUrl = evaluationId
        ? `${base}/dashboard/ai-resume/report/${evaluationId}`
        : `${base}/dashboard/ai-resume`;
      sendResumeReportNotification({
        to: session.user.email,
        hrName: session.user.name ?? "HR Team",
        candidateName: report.candidateName,
        score: report.trustScore,
        verdict: report.verdict,
        portalUrl,
      }).catch((e) => console.error("[ai-resume/analyze] Email notification failed:", e));
    }

    return NextResponse.json({ ...report, evaluationId });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[ai-resume/analyze] Error:", msg);
    return NextResponse.json({ error: "Failed to analyze resume", detail: msg }, { status: 500 });
  }
}
