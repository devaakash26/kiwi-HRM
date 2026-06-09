import { NextRequest, NextResponse } from "next/server";
import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";
import { getDataSource } from "@/lib/db/data-source";
import { AiResumeBatch, AiResumeBatchStatus } from "@/lib/db/entities/AiResumeBatch";
import { AiResumeBatchItem, AiResumeBatchItemStatus } from "@/lib/db/entities/AiResumeBatchItem";
import { AiResumeEvaluation } from "@/lib/db/entities/AiResumeEvaluation";
import { User } from "@/lib/db/entities/User";
import {
  type JobDescription,
  type AnalysisReport,
  extractPdfText,
  buildManualPrompt,
  buildJDFilePrompt,
  runAnalysis,
  GroqRateLimitError,
} from "@/lib/ai-resume/analysis";
import { publishToRoute } from "@/lib/queue/qstash";
import { sendBatchCompleteNotification } from "@/lib/email/batch-complete";

export const maxDuration = 60;

const CHUNK_SIZE = 2;

const RATE_LIMIT_BACKOFF_SECONDS = 30;

const BATCH_TIMEOUT_MS = 2 * 60 * 60 * 1000;

async function processBatch(req: NextRequest): Promise<NextResponse> {
  const { batchId } = (await req.json()) as { batchId: string };
  if (!batchId) return NextResponse.json({ error: "'batchId' is required." }, { status: 400 });

  const ds = await getDataSource();
  const batchRepo = ds.getRepository(AiResumeBatch);
  const itemRepo = ds.getRepository(AiResumeBatchItem);
  const evalRepo = ds.getRepository(AiResumeEvaluation);

  const batch = await batchRepo.findOne({ where: { id: batchId } });
  if (!batch) return NextResponse.json({ error: "Batch not found." }, { status: 404 });

  // Idempotency guard — a retried/duplicate QStash delivery should be a no-op.
  if (batch.status === AiResumeBatchStatus.COMPLETED || batch.status === AiResumeBatchStatus.FAILED) {
    return NextResponse.json({ ok: true, alreadyDone: true });
  }

  if (batch.status === AiResumeBatchStatus.PENDING) {
    batch.status = AiResumeBatchStatus.PROCESSING;
    await batchRepo.save(batch);
  }

  const items = await itemRepo.find({
    where: { batchId, status: AiResumeBatchItemStatus.PENDING },
    order: { createdAt: "ASC" },
    take: CHUNK_SIZE,
  });

  if (items.length === 0) {
    batch.status = AiResumeBatchStatus.COMPLETED;
    await batchRepo.save(batch);
    sendBatchCompletionEmail(ds, batch).catch((e) =>
      console.error("[ai-resume/batch/process] Completion email failed:", e),
    );
    return NextResponse.json({ ok: true, done: true });
  }

  const hasJDFile = !!batch.jdUrl;
  const jd: JobDescription | null = hasJDFile
    ? null
    : {
        role: batch.jdRole ?? "",
        skills: batch.jdSkills ?? [],
        bio: batch.jdBio ?? "",
        description: batch.jdDescription ?? "",
      };

  // Extract JD text once per chunk (it's the same JD for every item in the batch)
  let jdText: string | null = null;
  if (hasJDFile) {
    try {
      jdText = await extractPdfText(batch.jdUrl!);
    } catch (e) {
      console.error("[ai-resume/batch/process] Failed to extract JD text:", e);
    }
  }

  let hitRateLimit = false;

  await Promise.all(
    items.map(async (item) => {
      item.status = AiResumeBatchItemStatus.PROCESSING;
      await itemRepo.save(item);

      try {
        const resumeText = await extractPdfText(item.resumeUrl);
        if (!resumeText) throw new Error("Could not extract text from the resume PDF.");

        const prompt =
          hasJDFile && jdText
            ? buildJDFilePrompt(jdText, resumeText)
            : buildManualPrompt(jd!, resumeText);

        const report = await runAnalysis(prompt);

        const evaluation = await evalRepo.save(
          evalRepo.create({
            resumeUrl: item.resumeUrl,
            jdUrl: batch.jdUrl,
            jdRole: hasJDFile ? null : batch.jdRole,
            creatorId: batch.creatorId,
            companyId: batch.companyId,
            reportData: report as unknown as object,
          }),
        );

        item.status = AiResumeBatchItemStatus.COMPLETED;
        item.evaluationId = evaluation.id;
        await itemRepo.save(item);

        batch.completedCount += 1;
      } catch (e) {
        if (e instanceof GroqRateLimitError) {
          // Transient — leave it PENDING so a later, less-congested chunk retries it.
          console.warn(`[ai-resume/batch/process] Item ${item.id} rate-limited, re-queueing:`, e.message);
          hitRateLimit = true;
          item.status = AiResumeBatchItemStatus.PENDING;
          await itemRepo.save(item);
          return;
        }
        const msg = e instanceof Error ? e.message : String(e);
        console.error(`[ai-resume/batch/process] Item ${item.id} failed:`, msg);
        item.status = AiResumeBatchItemStatus.FAILED;
        item.errorMessage = msg.slice(0, 1000);
        await itemRepo.save(item);
        batch.failedCount += 1;
      }
    }),
  );

  await batchRepo.save(batch);

  const remaining = await itemRepo.count({
    where: { batchId, status: AiResumeBatchItemStatus.PENDING },
  });

  if (remaining > 0) {
    const elapsedMs = Date.now() - batch.createdAt.getTime();
    if (elapsedMs > BATCH_TIMEOUT_MS) {
      console.error(`[ai-resume/batch/process] Batch ${batchId} timed out with ${remaining} items still pending.`);
      batch.status = AiResumeBatchStatus.FAILED;
      await batchRepo.save(batch);
    } else {
      // Chain the next chunk — keeps each invocation comfortably inside maxDuration.
      // Back off when rate-limited so the TPM window can reset before retrying.
      await publishToRoute(
        "/api/hr/ai-resume/batch/process",
        { batchId },
        hitRateLimit ? RATE_LIMIT_BACKOFF_SECONDS : undefined,
      );
    }
  } else {
    batch.status = AiResumeBatchStatus.COMPLETED;
    await batchRepo.save(batch);
    sendBatchCompletionEmail(ds, batch).catch((e) =>
      console.error("[ai-resume/batch/process] Completion email failed:", e),
    );
  }

  return NextResponse.json({ ok: true, processed: items.length, remaining, hitRateLimit });
}

/**
 * Fire-and-forget: look up the creator's email and the top 3 candidates,
 * then send the batch-complete notification email.
 */
async function sendBatchCompletionEmail(
  ds: Awaited<ReturnType<typeof getDataSource>>,
  batch: AiResumeBatch,
) {
  const creator = await ds.getRepository(User).findOne({ where: { id: batch.creatorId } });
  if (!creator?.email) return;

  const completedItems = await ds.getRepository(AiResumeBatchItem).find({
    where: { batchId: batch.id, status: AiResumeBatchItemStatus.COMPLETED },
    relations: { evaluation: true },
  });

  const topCandidates = completedItems
    .filter((i) => i.evaluation)
    .map((i) => {
      const r = i.evaluation!.reportData as AnalysisReport;
      return { name: r.candidateName ?? "Unknown", score: r.trustScore ?? 0, verdict: r.verdict ?? "" };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const base = process.env.AUTH_URL ?? "http://localhost:4000";
  await sendBatchCompleteNotification({
    to: creator.email,
    hrName: creator.name ?? "HR Team",
    batchTitle: batch.title ?? "Batch Analysis",
    totalAnalyzed: batch.totalCount,
    completedCount: batch.completedCount,
    failedCount: batch.failedCount,
    topCandidates,
    portalUrl: `${base}/dashboard/ai-resume/history/${batch.id}`,
  });
}

export const POST = verifySignatureAppRouter(processBatch);
