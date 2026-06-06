import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";
import { Company } from "@/lib/db/entities/Company";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ds = await getDataSource();
  const user = await ds.getRepository(User).findOne({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let company = null;
  if (user.companyId) {
    const c = await ds.getRepository(Company).findOne({ where: { id: user.companyId } });
    if (c) company = { name: c.name, industry: c.industry, size: c.size, city: c.city, country: c.country, website: c.website };
  }

  return NextResponse.json({
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    designation: user.designation,
    department: user.department,
    dateOfBirth: user.dateOfBirth,
    bio: user.bio,
    image: user.image,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    company,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { name, phone, dateOfBirth, bio } = body;

  if (name !== undefined && !String(name).trim())
    return NextResponse.json({ error: "Name cannot be empty" }, { status: 400 });

  const ds = await getDataSource();
  const repo = ds.getRepository(User);
  const user = await repo.findOne({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (name !== undefined) user.name = String(name).trim();
  if (phone !== undefined) user.phone = phone ? String(phone).trim() : null;
  if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth || null;
  if (bio !== undefined) user.bio = bio ? String(bio).trim() : null;

  await repo.save(user);
  return NextResponse.json({ ok: true });
}
