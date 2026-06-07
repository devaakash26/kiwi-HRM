import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User, Role } from "@/lib/db/entities/User";
import { Company, CompanyStatus } from "@/lib/db/entities/Company";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== Role.SUPER_ADMIN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? 20)));
  const search = searchParams.get("search") ?? "";

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);
  const companyRepo = ds.getRepository(Company);

  const qb = userRepo
    .createQueryBuilder("u")
    .where("u.companyId IS NULL")
    .andWhere("u.role != :superAdmin", { superAdmin: Role.SUPER_ADMIN })
    .orderBy("u.createdAt", "DESC")
    .skip((page - 1) * limit)
    .take(limit);

  if (search) {
    qb.andWhere("(u.name ILIKE :q OR u.email ILIKE :q)", { q: `%${search}%` });
  }

  const [users, total] = await qb.getManyAndCount();

  const companies = await companyRepo.find({
    where: { status: CompanyStatus.ACTIVE },
    order: { name: "ASC" },
  });

  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      emailVerified: u.emailVerified,
      phone: u.phone,
      createdAt: u.createdAt,
    })),
    total,
    page,
    totalPages: Math.ceil(total / limit),
    companies: companies.map((c) => ({ id: c.id, name: c.name })),
  });
}
