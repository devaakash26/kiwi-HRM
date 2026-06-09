import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";
import { AiResumeBatch } from "@/lib/db/entities/AiResumeBatch";
import { AiResumeBatchItem, AiResumeBatchItemStatus } from "@/lib/db/entities/AiResumeBatchItem";
import type { AnalysisReport } from "@/lib/ai-resume/analysis";

interface Props {
  params: Promise<{ id: string }>;
}

function escapeCSV(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function GET(req: NextRequest, { params }: Props) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const ds = await getDataSource();
  const batch = await ds.getRepository(AiResumeBatch).findOne({ where: { id } });
  if (!batch) return NextResponse.json({ error: "Batch not found." }, { status: 404 });

  // Auth: only batch creator or same-company admin
  const dbUser = await ds.getRepository(User).findOne({ where: { id: session.user.id } });
  const isCreator = batch.creatorId === session.user.id;
  const isSameCompany = !!dbUser?.companyId && batch.companyId === dbUser.companyId;
  if (!isCreator && !isSameCompany)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const items = await ds.getRepository(AiResumeBatchItem).find({
    where: { batchId: id },
    relations: { evaluation: true },
  });

  // Build rows from completed items, sorted by trustScore descending
  const rows = items
    .filter((item) => item.status === AiResumeBatchItemStatus.COMPLETED && item.evaluation)
    .map((item) => {
      const report = item.evaluation!.reportData as AnalysisReport;
      return {
        item,
        report,
        score: report.trustScore ?? 0,
      };
    })
    .sort((a, b) => b.score - a.score);

  // CSV header
  const columns = [
    "Rank",
    "Candidate Name",
    "Email",
    "Phone",
    "Resume File",
    "Score",
    "Verdict",
    "Experience",
    "Education",
    "Strengths",
    "Weaknesses",
    "Skills Matched",
    "Skills Total",
    "Recommendation",
  ];

  const csvLines: string[] = [columns.map(escapeCSV).join(",")];

  rows.forEach(({ item, report }, index) => {
    const skillsMatched = Array.isArray(report.skillsMatch)
      ? report.skillsMatch.filter((s) => s.matched).length
      : 0;
    const skillsTotal = Array.isArray(report.skillsMatch) ? report.skillsMatch.length : 0;

    const row = [
      String(index + 1),
      report.candidateName ?? "Unknown",
      report.candidateEmail ?? "",
      report.candidatePhone ?? "",
      item.resumeFileName ?? "",
      String(report.trustScore ?? 0),
      report.verdict ?? "",
      report.experience ?? "",
      report.education ?? "",
      Array.isArray(report.strengths) ? report.strengths.join("; ") : "",
      Array.isArray(report.weaknesses) ? report.weaknesses.join("; ") : "",
      String(skillsMatched),
      String(skillsTotal),
      report.recommendation ?? "",
    ];

    csvLines.push(row.map(escapeCSV).join(","));
  });

  const csv = csvLines.join("\n");

  const safeTitle = (batch.title ?? `batch-${batch.id}`)
    .replace(/[^a-zA-Z0-9 _-]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 80);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="batch-report-${safeTitle}.csv"`,
    },
  });
}
