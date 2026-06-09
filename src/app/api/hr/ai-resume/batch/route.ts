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

const MAX_RESUMES = 200;

/**
 * Auto-generate a human-friendly batch title from the JD role + current date,
 * e.g. "Senior Frontend Engineer — Jun 9, 2026".
 */
function generateTitle(jdRole: string | null, jdFileUrl: string | null): string {
  const datePart = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  if (jdRole) return `${jdRole} — ${datePart}`;

  // Fall back to the JD file name when using a file upload
  if (jdFileUrl) {
    try {
      const url = new URL(jdFileUrl);
      const segments = url.pathname.split("/");
      const fileName = decodeURIComponent(segments[segments.length - 1] ?? "")
        .replace(/\.[^.]+$/, "") // strip extension
        .replace(/[_-]+/g, " ")  // normalise separators
        .trim();
      if (fileName) return `${fileName} — ${datePart}`;
    } catch {
      // URL parsing failed — fall through
    }
  }

  return `Batch Analysis — ${datePart}`;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { resumes, jdFileUrl, jd, title } = body as {
      resumes: ResumeFile[];
      jdFileUrl?: string | null;
      jd?: JobDescription;
      title?: string;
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

    const batchTitle =
      title && typeof title === "string" && title.trim()
        ? title.trim().slice(0, 255)
        : generateTitle(hasJDFile ? null : jd!.role, hasJDFile ? jdFileUrl! : null);

    const batch = await batchRepo.save(
      batchRepo.create({
        title: batchTitle,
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

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = req.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10) || 20));
    const skip = (page - 1) * limit;

    const ds = await getDataSource();
    const dbUser = await ds.getRepository(User).findOne({ where: { id: session.user.id } });

    const batchRepo = ds.getRepository(AiResumeBatch);
    const qb = batchRepo.createQueryBuilder("batch");

    // Show batches the user created OR batches from the same company
    if (dbUser?.companyId) {
      qb.where("(batch.creator_id = :userId OR batch.company_id = :companyId)", {
        userId: session.user.id,
        companyId: dbUser.companyId,
      });
    } else {
      qb.where("batch.creator_id = :userId", { userId: session.user.id });
    }

    qb.orderBy("batch.created_at", "DESC").skip(skip).take(limit);

    const [batches, total] = await qb.getManyAndCount();

    const hasActiveJobs = batches.some((b) => b.status === AiResumeBatchStatus.PROCESSING);

    return NextResponse.json({
      batches: batches.map((b) => ({
        id: b.id,
        title: b.title,
        status: b.status,
        totalCount: b.totalCount,
        completedCount: b.completedCount,
        failedCount: b.failedCount,
        createdAt: b.createdAt,
        jdRole: b.jdRole,
      })),
      total,
      page,
      limit,
      hasActiveJobs,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[ai-resume/batch] GET Error:", msg);
    return NextResponse.json({ error: "Failed to list batches", detail: msg }, { status: 500 });
  }
}
