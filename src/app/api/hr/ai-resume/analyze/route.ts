import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { GoogleGenerativeAI } from "@google/generative-ai";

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

function buildPrompt(jd: JobDescription): string {
  const skillsList = jd.skills.map((s, i) => `  ${i + 1}. ${s}`).join("\n");

  return `You are an expert HR recruiter and resume analyst. Analyze the attached resume PDF against the following job description and return a detailed assessment.

## Job Description
- **Role:** ${jd.role}
- **Company Bio:** ${jd.bio}
- **Job Description:** ${jd.description}
- **Required Skills:**
${skillsList}

## Instructions
1. Extract the candidate's name, email, and phone number from the resume. Use null if not found.
2. Write a concise 2-3 sentence summary of the candidate's profile.
3. Provide 5-8 specific strengths that match the job description. Reference actual resume content — do not use generic statements.
4. Provide 3-6 specific weaknesses or gaps relative to the job requirements. Be honest and specific.
5. For EACH skill listed in the required skills above, determine if the candidate demonstrates that skill in their resume. Set "matched" to true/false and provide a brief "note" explaining why.
6. Summarize the candidate's work experience in a paragraph.
7. Summarize the candidate's education in a paragraph.
8. Assign a trustScore from 0-100 based on how well the candidate fits the role. Be honest — do NOT inflate scores. Use this scale:
   - 80-100: Strong Match — candidate clearly meets most/all requirements
   - 50-79: Moderate Match — candidate meets some requirements but has gaps
   - 0-49: Weak Match — candidate does not fit the role well
9. Set the verdict to exactly one of: "Strong Match", "Moderate Match", or "Weak Match" based on the trustScore range above.
10. Write a final recommendation paragraph advising the recruiter on whether to proceed with this candidate.

## Response Format
Return ONLY a valid JSON object (no markdown fences, no extra text) with this exact structure:
{
  "trustScore": <number 0-100>,
  "verdict": "<Strong Match | Moderate Match | Weak Match>",
  "candidateName": "<string>",
  "candidateEmail": "<string | null>",
  "candidatePhone": "<string | null>",
  "summary": "<string>",
  "strengths": ["<string>", ...],
  "weaknesses": ["<string>", ...],
  "skillsMatch": [{"skill": "<string>", "matched": <boolean>, "note": "<string>"}, ...],
  "experience": "<string>",
  "education": "<string>",
  "recommendation": "<string>"
}`;
}

function parseJsonFromText(text: string): unknown {
  // Strip markdown code fences if present
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, "").replace(/\n?```\s*$/, "");
  }
  return JSON.parse(cleaned);
}

function validateReport(data: unknown): AnalysisReport {
  const report = data as AnalysisReport;

  // Clamp trustScore to 0-100
  if (typeof report.trustScore !== "number" || isNaN(report.trustScore)) {
    report.trustScore = 0;
  }
  report.trustScore = Math.max(0, Math.min(100, Math.round(report.trustScore)));

  // Ensure verdict is valid
  const validVerdicts = ["Strong Match", "Moderate Match", "Weak Match"];
  if (!validVerdicts.includes(report.verdict)) {
    if (report.trustScore >= 80) report.verdict = "Strong Match";
    else if (report.trustScore >= 50) report.verdict = "Moderate Match";
    else report.verdict = "Weak Match";
  }

  // Ensure arrays
  if (!Array.isArray(report.strengths)) report.strengths = [];
  if (!Array.isArray(report.weaknesses)) report.weaknesses = [];
  if (!Array.isArray(report.skillsMatch)) report.skillsMatch = [];

  // Ensure strings
  report.candidateName = report.candidateName ?? "Unknown";
  report.candidateEmail = report.candidateEmail ?? null;
  report.candidatePhone = report.candidatePhone ?? null;
  report.summary = report.summary ?? "";
  report.experience = report.experience ?? "";
  report.education = report.education ?? "";
  report.recommendation = report.recommendation ?? "";

  return report;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { resumeUrl, jd } = body as {
      resumeUrl: string;
      jd: JobDescription;
    };

    // --- Validate inputs ---
    if (!resumeUrl || typeof resumeUrl !== "string") {
      return NextResponse.json(
        { error: "'resumeUrl' is required." },
        { status: 400 },
      );
    }

    if (!jd || typeof jd !== "object") {
      return NextResponse.json(
        { error: "'jd' (job description) object is required." },
        { status: 400 },
      );
    }

    if (!jd.role || typeof jd.role !== "string") {
      return NextResponse.json(
        { error: "'jd.role' is required." },
        { status: 400 },
      );
    }

    if (!Array.isArray(jd.skills) || jd.skills.length === 0) {
      return NextResponse.json(
        { error: "'jd.skills' must be a non-empty array." },
        { status: 400 },
      );
    }

    // --- Fetch the resume PDF from Cloudinary ---
    const resumeResponse = await fetch(resumeUrl);
    if (!resumeResponse.ok) {
      return NextResponse.json(
        { error: "Failed to fetch resume from the provided URL." },
        { status: 400 },
      );
    }

    const resumeBuffer = Buffer.from(await resumeResponse.arrayBuffer());
    const base64ResumeData = resumeBuffer.toString("base64");

    // --- Call Gemini API ---
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = buildPrompt(jd);

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: "application/pdf",
          data: base64ResumeData,
        },
      },
      { text: prompt },
    ]);

    const responseText = result.response.text();
    if (!responseText) {
      return NextResponse.json(
        { error: "Empty response from AI model." },
        { status: 502 },
      );
    }

    // --- Parse and validate the response ---
    let parsed: unknown;
    try {
      parsed = parseJsonFromText(responseText);
    } catch {
      console.error(
        "[ai-resume/analyze] Failed to parse Gemini response:",
        responseText.slice(0, 500),
      );
      return NextResponse.json(
        { error: "AI returned an invalid response format." },
        { status: 502 },
      );
    }

    const report = validateReport(parsed);

    return NextResponse.json(report);
  } catch (error) {
    console.error("[ai-resume/analyze] Error:", error);
    return NextResponse.json(
      { error: "Failed to analyze resume" },
      { status: 500 },
    );
  }
}
