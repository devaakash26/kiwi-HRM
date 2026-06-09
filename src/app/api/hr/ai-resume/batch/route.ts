import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";
import { AiResumeBatch, AiResumeBatchStatus } from "@/lib/db/entities/AiResumeBatch";
import { AiResumeBatchItem, AiResumeBatchItemStatus } from "@/lib/db/entities/AiResumeBatchItem";
import { publishToRoute } from "@/lib/queue/qstash";

interface JobDescription {
  role: string;
  skills: string[];
  bio: string;
  description: string;
}

interface ResumeFile {
  url: string;
  fileName?: string | null;
}

const MAX_RESUMES = 50;

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { resumes, jdFileUrl, jd } = body as {
      resumes: ResumeFile[];
      jdFileUrl?: string | null;
      jd?: JobDescription;
    };

    if (!Array.isArray(resumes) || resumes.length === 0)
      return NextResponse.json({ error: "'resumes' must be a non-empty array." }, { status: 400 });
    if (resumes.length > MAX_RESUMES)
      return NextResponse.json({ error: `You can analyze at most ${MAX_RESUMES} resumes per batch.` }, { status: 400 });
    for (const r of resumes) {
      if (!r?.url || typeof r.url !== "string")
        return NextResponse.json({ error: "Each resume needs a valid 'url'." }, { status: 400 });
    }

    const hasJDFile = !!jdFileUrl && typeof jdFileUrl === "string";
    if (!hasJDFile) {
      if (!jd || typeof jd !== "object")
        return NextResponse.json({ error: "'jd' object is required." }, { status: 400 });
      if (!jd.role || typeof jd.role !== "string")
        return NextResponse.json({ error: "'jd.role' is required." }, { status: 400 });
      if (!Array.isArray(jd.skills) || jd.skills.length === 0)
        return NextResponse.json({ error: "'jd.skills' must be a non-empty array." }, { status: 400 });
    }

    const ds = await getDataSource();
    const dbUser = await ds.getRepository(User).findOne({ where: { id: session.user.id } });

    const batchRepo = ds.getRepository(AiResumeBatch);
    const itemRepo = ds.getRepository(AiResumeBatchItem);

    const batch = await batchRepo.save(
      batchRepo.create({
        jdUrl: hasJDFile ? jdFileUrl! : null,
        jdRole: hasJDFile ? null : jd!.role,
        jdSkills: hasJDFile ? null : jd!.skills,
        jdBio: hasJDFile ? null : (jd!.bio ?? null),
        jdDescription: hasJDFile ? null : (jd!.description ?? null),
        creatorId: session.user.id,
        companyId: dbUser?.companyId ?? null,
        status: AiResumeBatchStatus.PENDING,
        totalCount: resumes.length,
      }),
    );

    await itemRepo.insert(
      resumes.map((r) =>
        itemRepo.create({
          batchId: batch.id,
          resumeUrl: r.url,
          resumeFileName: r.fileName ?? null,
          status: AiResumeBatchItemStatus.PENDING,
        }),
      ),
    );

    await publishToRoute("/api/hr/ai-resume/batch/process", { batchId: batch.id });

    return NextResponse.json({ batchId: batch.id });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[ai-resume/batch] Error:", msg);
    return NextResponse.json({ error: "Failed to start batch analysis", detail: msg }, { status: 500 });
  }
}
