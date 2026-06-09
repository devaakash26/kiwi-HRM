import { extractText, getDocumentProxy } from "unpdf";

export interface JobDescription {
  role: string;
  skills: string[];
  bio: string;
  description: string;
}

export interface AnalysisReport {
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

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

export async function extractPdfText(url: string): Promise<string> {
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

export function buildManualPrompt(jd: JobDescription, resumeText: string): string {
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

export function buildJDFilePrompt(jdText: string, resumeText: string): string {
  return `You are an expert HR recruiter. Analyze the resume against the job description below.

## Job Description
${jdText}

## Candidate Resume
${resumeText}

${INSTRUCTIONS}`;
}

export function validateReport(data: unknown): AnalysisReport {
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

/** Thrown when Groq's tokens-per-minute limit is hit and the caller should back off and retry later. */
export class GroqRateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GroqRateLimitError";
  }
}

function parseRetryAfterSeconds(headers: Headers, errText: string): number {
  const header = headers.get("retry-after");
  if (header && !isNaN(Number(header))) return Number(header);
  const match = errText.match(/try again in ([\d.]+)s/i);
  if (match) return parseFloat(match[1]);
  return 5;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGroq(prompt: string, maxTokens: number): Promise<Response> {
  return fetch(GROQ_API_URL, {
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
      max_tokens: maxTokens,
    }),
  });
}

/**
 * Sends the prompt to Groq and returns a validated AnalysisReport.
 * Retries once on a short rate-limit wait (Groq's TPM limit resets quickly);
 * if the wait is too long to absorb here, throws GroqRateLimitError so the
 * caller can back off (e.g. re-queue the item for a later batch chunk).
 */
export async function runAnalysis(prompt: string, maxTokens = 2048): Promise<AnalysisReport> {
  const MAX_INLINE_WAIT_SECONDS = 12;
  let groqRes = await callGroq(prompt, maxTokens);

  if (groqRes.status === 429) {
    const errText = await groqRes.text();
    const waitSeconds = parseRetryAfterSeconds(groqRes.headers, errText);
    if (waitSeconds > MAX_INLINE_WAIT_SECONDS) throw new GroqRateLimitError(errText);

    await sleep(waitSeconds * 1000 + 300);
    groqRes = await callGroq(prompt, maxTokens);
    if (groqRes.status === 429) {
      const retryErrText = await groqRes.text();
      throw new GroqRateLimitError(retryErrText);
    }
  }

  if (!groqRes.ok) {
    const errText = await groqRes.text();
    throw new Error(`Groq error: ${errText}`);
  }

  const groqData = await groqRes.json();
  const content: string | undefined = groqData.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from AI model.");

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error(`AI returned an invalid response format: ${content.slice(0, 500)}`);
  }

  return validateReport(parsed);
}
