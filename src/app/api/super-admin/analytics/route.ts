import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User, Role, UserStatus } from "@/lib/db/entities/User";
import { Company, CompanyStatus } from "@/lib/db/entities/Company";

export async function GET() {
  const session = await auth();
  if (!session || session.user.role !== Role.SUPER_ADMIN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);
  const companyRepo = ds.getRepository(Company);

  const [
    totalUsers,
    totalCompanies,
    activeUsers,
    pausedUsers,
    totalAdmins,
    recentCompanies,
    recentUsers,
  ] = await Promise.all([
    userRepo.count(),
    companyRepo.count(),
    userRepo.count({ where: { status: UserStatus.ACTIVE } }),
    userRepo.count({ where: { status: UserStatus.PAUSED } }),
    userRepo.count({ where: { role: Role.ADMIN } }),
    companyRepo.find({ order: { createdAt: "DESC" }, take: 5 }),
    userRepo.find({
      order: { createdAt: "DESC" },
      take: 6,
      relations: { company: true },
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalUsers,
      totalCompanies,
      activeUsers,
      pausedUsers,
      totalAdmins,
    },
    recentCompanies: recentCompanies.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      industry: c.industry,
      status: c.status,
      createdAt: c.createdAt,
    })),
    recentUsers: recentUsers.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt,
      company: u.company ? { name: u.company.name } : null,
    })),
  });
}
