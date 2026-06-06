import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { Company, CompanyStatus } from "@/lib/db/entities/Company";
import { User, Role } from "@/lib/db/entities/User";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== Role.SUPER_ADMIN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.min(
    50,
    Math.max(1, Number(searchParams.get("limit") ?? 20)),
  );
  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") as CompanyStatus | null;

  const ds = await getDataSource();
  const companyRepo = ds.getRepository(Company);
  const userRepo = ds.getRepository(User);

  const qb = companyRepo
    .createQueryBuilder("c")
    .orderBy("c.createdAt", "DESC")
    .skip((page - 1) * limit)
    .take(limit);

  if (search) qb.andWhere("c.name ILIKE :q", { q: `%${search}%` });
  if (status) qb.andWhere("c.status = :status", { status });

  const [companies, total] = await qb.getManyAndCount();

  // Fetch employee counts per company
  const counts = await userRepo
    .createQueryBuilder("u")
    .select("u.companyId", "companyId")
    .addSelect("COUNT(u.id)", "count")
    .where("u.companyId IN (:...ids)", {
      ids: companies.map((c) => c.id).length
        ? companies.map((c) => c.id)
        : ["none"],
    })
    .groupBy("u.companyId")
    .getRawMany();

  const countMap: Record<string, number> = {};
  for (const row of counts) countMap[row.companyId] = Number(row.count);

  return NextResponse.json({
    companies: companies.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      industry: c.industry,
      size: c.size,
      city: c.city,
      country: c.country,
      status: c.status,
      website: c.website,
      createdAt: c.createdAt,
      employeeCount: countMap[c.id] ?? 0,
    })),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== Role.SUPER_ADMIN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { companyId, status } = await req.json();
  if (!companyId || !Object.values(CompanyStatus).includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const ds = await getDataSource();
  const companyRepo = ds.getRepository(Company);
  const company = await companyRepo.findOne({ where: { id: companyId } });
  if (!company)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  company.status = status;
  await companyRepo.save(company);
  return NextResponse.json({ message: "Company status updated" });
}
