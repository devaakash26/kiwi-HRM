import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { extractText, getDocumentProxy } from "unpdf";
import { sendResumeReportNotification } from "@/lib/email/resume-report";
import { getDataSource } from "@/lib/db/data-source";
import { AiResumeEvaluation } from "@/lib/db/entities/AiResumeEvaluation";
import { User } from "@/lib/db/entities/User";

interface JobDescription {
  role: string;
  skills: string[];
  bio: string;
  description: string;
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
  skillsMatch: Array<{ skill: string; matched: boolean; note: string }>;
  experience: string;
  education: string;
  recommendation: string;
}

export const maxDuration = 60;

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

async function extractPdfText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch file (${response.status}): ${url}`);
  const buffer = new Uint8Array(await response.arrayBuffer());
  const pdf = await getDocumentProxy(buffer);
  const { text } = await extractText(pdf, { mergePages: true });
  return text.trim();
}

const JSON_SCHEMA = `{"trustScore":<0-100>,"verdict":"<Strong Match|Moderate Match|Weak Match>","candidateName":"<string>","candidateEmail":<string|null>,"candidatePhone":<string|null>,"summary":"<string>","strengths":["<string>",...],"weaknesses":["<string>",...],"skillsMatch":[{"skill":"<string>","matched":<boolean>,"note":"<string>"},...],"experience":"<string>","education":"<string>","recommendation":"<string>"}`;

const INSTRUCTIONS = `Instructions:
1. Extract candidate name, email, phone from the resume (use null if missing).
2. Write a 2-sentence summary of the candidate's profile.
3. List 3-5 specific strengths that match the JD — cite actual resume content, no generic filler.
4. List 2-4 specific weaknesses or gaps relative to the JD requirements. Be honest.
5. For each required skill, set "matched" true/false with a one-line "note" explaining why.
6. Summarize work experience in 2-3 sentences.
7. Summarize education in 1-2 sentences.
8. Assign trustScore 0–100 honestly: 80–100 = Strong Match, 50–79 = Moderate Match, 0–49 = Weak Match.
9. Set verdict to exactly one of: "Strong Match", "Moderate Match", "Weak Match".
10. Write a 2-3 sentence final recommendation for the recruiter.

Be concise — short, specific sentences. No filler or repetition.

Return ONLY valid JSON — no markdown, no code fences, no extra text:
${JSON_SCHEMA}`;

function buildManualPrompt(jd: JobDescription, resumeText: string): string {
  const skillsList = jd.skills.map((s, i) => `  ${i + 1}. ${s}`).join("\n");
  return `You are an expert HR recruiter. Analyze the resume against the job description below.

## Job Description
- Role: ${jd.role}
- Company Bio: ${jd.bio || "Not specified"}
- Description: ${jd.description || "Not specified"}
- Required Skills:
${skillsList}

## Candidate Resume
${resumeText}

${INSTRUCTIONS}`;
}

function buildJDFilePrompt(jdText: string, resumeText: string): string {
  return `You are an expert HR recruiter. Analyze the resume against the job description below.

## Job Description
${jdText}

## Candidate Resume
${resumeText}

${INSTRUCTIONS}`;
}

function validateReport(data: unknown): AnalysisReport {
  const r = data as AnalysisReport;
  if (typeof r.trustScore !== "number" || isNaN(r.trustScore)) r.trustScore = 0;
  r.trustScore = Math.max(0, Math.min(100, Math.round(r.trustScore)));
  const valid = ["Strong Match", "Moderate Match", "Weak Match"];
  if (!valid.includes(r.verdict)) {
    r.verdict = r.trustScore >= 80 ? "Strong Match" : r.trustScore >= 50 ? "Moderate Match" : "Weak Match";
  }
  if (!Array.isArray(r.strengths)) r.strengths = [];
  if (!Array.isArray(r.weaknesses)) r.weaknesses = [];
  if (!Array.isArray(r.skillsMatch)) r.skillsMatch = [];
  r.candidateName = r.candidateName ?? "Unknown";
  r.candidateEmail = r.candidateEmail ?? null;
  r.candidatePhone = r.candidatePhone ?? null;
  r.summary = r.summary ?? "";
  r.experience = r.experience ?? "";
  r.education = r.education ?? "";
  r.recommendation = r.recommendation ?? "";
  return r;
}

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

    // Call Groq
    const groqRes = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content:
              "You are an expert HR recruiter and resume analyst. " +
              "Always return ONLY valid JSON with no markdown, no code blocks, no extra text. " +
              "Follow the exact JSON structure the user specifies.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.1,
        response_format: { type: "json_object" },
        max_tokens: 2048,
      }),
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      console.error("[ai-resume/analyze] Groq error:", errText);
      return NextResponse.json({ error: "AI service error. Please try again." }, { status: 502 });
    }

    const groqData = await groqRes.json();
    const content: string | undefined = groqData.choices?.[0]?.message?.content;
    if (!content)
      return NextResponse.json({ error: "Empty response from AI model." }, { status: 502 });

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      console.error("[ai-resume/analyze] JSON parse error:", content.slice(0, 500));
      return NextResponse.json({ error: "AI returned an invalid response format." }, { status: 502 });
    }

    const report = validateReport(parsed);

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
