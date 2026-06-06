import { auth } from "@/lib/auth/config";
import { redirect } from "next/navigation";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";
import { Company } from "@/lib/db/entities/Company";
import HRTopBar from "@/components/hr-admin/HRTopBar";
import HRSidebar from "@/components/hr-admin/HRSidebar";
import { Sparkles } from "lucide-react";

export const metadata = { title: "AI Resume Checker — Kiwi HR" };

export default async function AIResumePage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role === "SUPER_ADMIN") redirect("/super-admin");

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
        <div className="flex-1 overflow-auto pb-20 md:pb-0 flex items-center justify-center p-8">
          <div className="text-center max-w-sm">
            <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-violet-500 to-indigo-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-violet-200">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">AI Resume Checker</h2>
            <p className="text-sm text-gray-500 leading-relaxed">
              Upload candidate resumes and let AI score, rank, and summarise them for your open positions. Coming soon!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
