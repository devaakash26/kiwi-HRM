import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User, Role } from "@/lib/db/entities/User";
import { MoreThanOrEqual } from "typeorm";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const companyId = session.user.companyId;
  if (!companyId) return NextResponse.json([]);

  const since = new Date();
  since.setDate(since.getDate() - 30);

  const ds = await getDataSource();
  const users = await ds.getRepository(User).find({
    where: { companyId, role: Role.USER, createdAt: MoreThanOrEqual(since) },
    order: { createdAt: "DESC" },
    take: 12,
  });

  return NextResponse.json(
    users.map((u) => ({
      id: u.id,
      name: u.name,
      image: u.image,
      designation: u.designation,
      department: u.department,
      createdAt: u.createdAt,
    })),
  );
}
