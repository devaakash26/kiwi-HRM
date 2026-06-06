import { auth } from "@/lib/auth/config";
import { redirect, notFound } from "next/navigation";
import { getDataSource } from "@/lib/db/data-source";
import { AiResumeEvaluation } from "@/lib/db/entities/AiResumeEvaluation";
import { User } from "@/lib/db/entities/User";
import { Company } from "@/lib/db/entities/Company";
import HRTopBar from "@/components/hr-admin/HRTopBar";
import HRSidebar from "@/components/hr-admin/HRSidebar";
import ReportViewer from "@/components/hr-admin/ai-resume/ReportViewer";

export const metadata = { title: "Resume Analysis Report — Kiwi HR" };

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ReportPage({ params }: Props) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role === "SUPER_ADMIN") redirect("/super-admin");
  if (session.user.role === "USER") redirect("/dashboard");

  const { id } = await params;

  const ds = await getDataSource();

  const evaluation = await ds.getRepository(AiResumeEvaluation).findOne({
    where: { id },
  });

  if (!evaluation) notFound();

  // Only the creator (or same company admins) can view the report
  const dbUser = await ds.getRepository(User).findOne({ where: { id: session.user.id } });
  const isCreator = evaluation.creatorId === session.user.id;
  const isSameCompany = dbUser?.companyId && evaluation.companyId === dbUser.companyId;
  if (!isCreator && !isSameCompany) notFound();

  let companyName = "Kiwi HR";
  if (dbUser?.companyId) {
    const company = await ds.getRepository(Company).findOne({ where: { id: dbUser.companyId } });
    if (company) companyName = company.name.toUpperCase();
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-gray-50">
      <HRTopBar
        companyName={companyName}
        userName={dbUser?.name ?? session.user.name ?? null}
        userEmail={session.user.email ?? ""}
        userImage={dbUser?.image ?? session.user.image ?? null}
        userRole={session.user.role}
      />
      <div className="flex flex-1 overflow-hidden">
        <HRSidebar />
        <div className="flex-1 overflow-auto pb-20 md:pb-0 p-4 lg:p-6">
          <ReportViewer
            report={evaluation.reportData as Parameters<typeof ReportViewer>[0]["report"]}
            jdRole={evaluation.jdRole ?? ""}
            createdAt={evaluation.createdAt.toISOString()}
          />
        </div>
      </div>
    </div>
  );
}
