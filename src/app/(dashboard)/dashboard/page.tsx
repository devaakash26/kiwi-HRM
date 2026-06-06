import { auth } from "@/lib/auth/config";
import { redirect } from "next/navigation";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";
import { Company } from "@/lib/db/entities/Company";
import OnboardingModal from "@/components/onboarding/OnboardingModal";
import HRTopBar from "@/components/hr-admin/HRTopBar";
import HRSidebar from "@/components/hr-admin/HRSidebar";
import HRDashboard from "@/components/hr-admin/HRDashboard";

export default async function DashboardPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role === "SUPER_ADMIN") redirect("/super-admin");

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);
  const dbUser = await userRepo.findOne({ where: { id: session.user.id } });

  // Check onboarding status
  const showOnboarding =
    !!dbUser && !dbUser.onboardingCompleted && session.user.role === "ADMIN";
  const onboardingUser =
    showOnboarding && dbUser
      ? {
          id: dbUser.id,
          name: dbUser.name,
          email: dbUser.email,
          phone: dbUser.phone,
          designation: dbUser.designation,
          department: dbUser.department,
        }
      : null;

  // Fetch company name
  let companyName = "Kiwi HR";
  if (dbUser?.companyId) {
    const companyRepo = ds.getRepository(Company);
    const company = await companyRepo.findOne({
      where: { id: dbUser.companyId },
    });
    if (company) companyName = company.name.toUpperCase();
  }

  const dashboardUser = {
    name: dbUser?.name ?? session.user.name ?? null,
    email: session.user.email ?? "",
    image: dbUser?.image ?? session.user.image ?? null,
    designation: dbUser?.designation ?? null,
    companyId: dbUser?.companyId ?? null,
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-gray-50">
      {showOnboarding && onboardingUser && (
        <OnboardingModal user={onboardingUser} />
      )}

      {/* Top bar */}
      <HRTopBar
        companyName={companyName}
        userName={dashboardUser.name}
        userEmail={dashboardUser.email}
        userImage={dashboardUser.image}
        userRole={session.user.role}
      />

      {/* Body: sidebar + content */}
      <div className="flex flex-1 overflow-hidden">
        <HRSidebar />
        <HRDashboard user={dashboardUser} />
      </div>
    </div>
  );
}
