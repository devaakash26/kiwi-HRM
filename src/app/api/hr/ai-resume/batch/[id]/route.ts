import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";
import { AiResumeBatch } from "@/lib/db/entities/AiResumeBatch";
import { AiResumeBatchItem, AiResumeBatchItemStatus } from "@/lib/db/entities/AiResumeBatchItem";

interface Props {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: Props) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const ds = await getDataSource();
  const batch = await ds.getRepository(AiResumeBatch).findOne({ where: { id } });
  if (!batch) return NextResponse.json({ error: "Batch not found." }, { status: 404 });

  const dbUser = await ds.getRepository(User).findOne({ where: { id: session.user.id } });
  const isCreator = batch.creatorId === session.user.id;
  const isSameCompany = !!dbUser?.companyId && batch.companyId === dbUser.companyId;
  if (!isCreator && !isSameCompany)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const items = await ds.getRepository(AiResumeBatchItem).find({
    where: { batchId: id },
    relations: { evaluation: true },
    order: { createdAt: "ASC" },
  });

  const candidates = items
    .filter((item) => item.status === AiResumeBatchItemStatus.COMPLETED && item.evaluation)
    .map((item) => ({
      itemId: item.id,
      evaluationId: item.evaluationId,
      resumeFileName: item.resumeFileName,
      report: item.evaluation!.reportData,
    }))
    .sort((a, b) => {
      const scoreA = (a.report as { trustScore?: number }).trustScore ?? 0;
      const scoreB = (b.report as { trustScore?: number }).trustScore ?? 0;
      return scoreB - scoreA;
    });

  const failed = items
    .filter((item) => item.status === AiResumeBatchItemStatus.FAILED)
    .map((item) => ({ itemId: item.id, resumeFileName: item.resumeFileName, error: item.errorMessage }));

  return NextResponse.json({
    batchId: batch.id,
    status: batch.status,
    totalCount: batch.totalCount,
    completedCount: batch.completedCount,
    failedCount: batch.failedCount,
    candidates,
    failed,
  });
}
