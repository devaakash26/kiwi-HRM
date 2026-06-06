import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User, Role, UserStatus } from "@/lib/db/entities/User";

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
  const role = searchParams.get("role") as Role | null;
  const search = searchParams.get("search") ?? "";

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);

  const qb = userRepo
    .createQueryBuilder("u")
    .leftJoinAndSelect("u.company", "c")
    .orderBy("u.createdAt", "DESC")
    .skip((page - 1) * limit)
    .take(limit);

  if (role) qb.andWhere("u.role = :role", { role });
  if (search) {
    qb.andWhere("(u.name ILIKE :q OR u.email ILIKE :q)", {
      q: `%${search}%`,
    });
  }

  const [users, total] = await qb.getManyAndCount();

  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
      phone: u.phone,
      designation: u.designation,
      department: u.department,
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
      company: u.company
        ? { id: u.company.id, name: u.company.name, slug: u.company.slug }
        : null,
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

  const body = await req.json();
  const { userId, status } = body;

  if (!userId || !status || !Object.values(UserStatus).includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);
  const user = await userRepo.findOne({ where: { id: userId } });

  if (!user)
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  if (user.role === Role.SUPER_ADMIN) {
    return NextResponse.json(
      { error: "Cannot modify a Super Admin" },
      { status: 403 },
    );
  }

  user.status = status;
  user.isActive = status === UserStatus.ACTIVE;
  await userRepo.save(user);

  return NextResponse.json({ message: "User status updated" });
}
