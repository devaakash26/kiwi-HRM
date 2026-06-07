import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";

export const maxDuration = 30;

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { role } = body;

    if (!role || typeof role !== "string" || role.trim().length === 0) {
      return NextResponse.json(
        { error: "A valid 'role' field is required." },
        { status: 400 },
      );
    }

    const groqResponse = await fetch(GROQ_API_URL, {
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
              "You are an expert HR consultant and technical recruiter. " +
              "When given a job role, you return a JSON object with a single key " +
              '"skills" containing an array of 10-12 of the most relevant ' +
              "technical and soft skills for that role. " +
              "Order them by relevance. Be specific and practical — " +
              "avoid generic filler skills. Return ONLY valid JSON.",
          },
          {
            role: "user",
            content: `List the 10-12 most relevant skills (both technical and soft skills) for the role: "${role.trim()}"`,
          },
        ],
        temperature: 0.3,
        response_format: { type: "json_object" },
      }),
    });

    if (!groqResponse.ok) {
      const errorText = await groqResponse.text();
      console.error("[ai-resume/suggest-skills] Groq API error:", errorText);
      return NextResponse.json(
        { error: "Failed to fetch skill suggestions from AI." },
        { status: 502 },
      );
    }

    const groqData = await groqResponse.json();
    const content = groqData.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json(
        { error: "Empty response from AI." },
        { status: 502 },
      );
    }

    const parsed = JSON.parse(content);
    const skills: string[] = Array.isArray(parsed.skills) ? parsed.skills : [];

    if (skills.length === 0) {
      return NextResponse.json(
        { error: "AI returned no skills." },
        { status: 502 },
      );
    }

    return NextResponse.json({ skills });
  } catch (error) {
    console.error("[ai-resume/suggest-skills] Error:", error);
    return NextResponse.json(
      { error: "Failed to suggest skills" },
      { status: 500 },
    );
  }
}
