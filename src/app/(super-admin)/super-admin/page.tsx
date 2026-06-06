import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User, Role, UserStatus } from "@/lib/db/entities/User";
import { Company } from "@/lib/db/entities/Company";
import DashboardShell from "@/components/super-admin/DashboardShell";

async function getDashboardData() {
  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);
  const companyRepo = ds.getRepository(Company);

  const [
    totalUsers,
    totalCompanies,
    activeUsers,
    totalAdmins,
    recentCompanies,
    recentUsers,
  ] = await Promise.all([
    userRepo.count(),
    companyRepo.count(),
    userRepo.count({ where: { status: UserStatus.ACTIVE } }),
    userRepo.count({ where: { role: Role.ADMIN } }),
    companyRepo.find({ order: { createdAt: "DESC" }, take: 5 }),
    userRepo.find({
      order: { createdAt: "DESC" },
      take: 6,
      relations: { company: true },
    }),
  ]);

  return {
    stats: { totalUsers, totalCompanies, activeUsers, totalAdmins },
    // Serialize to plain objects so Next.js can pass them to Client Components
    recentCompanies: recentCompanies.map((c) => ({
      id: c.id,
      name: c.name,
      industry: c.industry ?? null,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
    })),
    recentUsers: recentUsers.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt.toISOString(),
      company: u.company ? { name: u.company.name } : null,
    })),
  };
}

export default async function SuperAdminDashboard() {
  const session = await auth();
  const data = await getDashboardData();

  return (
    <DashboardShell
      userName={session?.user?.name ?? "Super Admin"}
      stats={data.stats}
      recentCompanies={data.recentCompanies}
      recentUsers={data.recentUsers}
    />
  );
}
