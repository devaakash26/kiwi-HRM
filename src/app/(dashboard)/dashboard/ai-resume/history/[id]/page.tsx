import { auth } from "@/lib/auth/config";
import { redirect } from "next/navigation";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";
import { Company } from "@/lib/db/entities/Company";
import HRTopBar from "@/components/hr-admin/HRTopBar";
import HRSidebar from "@/components/hr-admin/HRSidebar";
import BatchDetail from "@/components/hr-admin/ai-resume/BatchDetail";

export const metadata = { title: "Batch Analysis — Kiwi HR" };

interface Props {
  params: Promise<{ id: string }>;
}

export default async function BatchDetailPage({ params }: Props) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role === "SUPER_ADMIN") redirect("/super-admin");
  if (session.user.role === "USER") redirect("/dashboard");

  const { id } = await params;

  const ds = await getDataSource();
  const dbUser = await ds.getRepository(User).findOne({ where: { id: session.user.id } });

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
          <BatchDetail batchId={id} />
        </div>
      </div>
    </div>
  );
}
