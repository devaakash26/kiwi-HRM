import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";
import { ILike } from "typeorm";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const companyId = session.user.companyId;
  if (!companyId) return NextResponse.json([]);

  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 1) return NextResponse.json([]);

  const pattern = `%${q}%`;

  const ds = await getDataSource();
  const repo = ds.getRepository(User);

  // Search by name OR email OR designation — all within same company
  const [byName, byEmail, byDesignation] = await Promise.all([
    repo.find({ where: { companyId, name: ILike(pattern) }, take: 8 }),
    repo.find({ where: { companyId, email: ILike(pattern) }, take: 8 }),
    repo.find({ where: { companyId, designation: ILike(pattern) }, take: 8 }),
  ]);

  // Merge and deduplicate by id
  const seen = new Set<string>();
  const results: User[] = [];
  for (const u of [...byName, ...byEmail, ...byDesignation]) {
    if (!seen.has(u.id)) {
      seen.add(u.id);
      results.push(u);
    }
    if (results.length >= 8) break;
  }

  return NextResponse.json(
    results.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      designation: u.designation,
      department: u.department,
      image: u.image,
      role: u.role,
    })),
  );
}
