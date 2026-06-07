import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User, Role, UserStatus } from "@/lib/db/entities/User";
import { Company } from "@/lib/db/entities/Company";
import { sendAccessGrantedEmail } from "@/lib/email/access-granted";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== Role.SUPER_ADMIN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const { userId, companyId, role, designation, department } = body;

  if (!userId || !companyId) {
    return NextResponse.json(
      { error: "userId and companyId are required" },
      { status: 400 },
    );
  }

  if (role && !Object.values(Role).includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }
  if (role === Role.SUPER_ADMIN) {
    return NextResponse.json({ error: "Cannot grant Super Admin via this flow" }, { status: 403 });
  }

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);
  const companyRepo = ds.getRepository(Company);

  const user = await userRepo.findOne({ where: { id: userId } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (user.companyId) {
    return NextResponse.json({ error: "User already belongs to a company" }, { status: 409 });
  }
  if (user.role === Role.SUPER_ADMIN) {
    return NextResponse.json({ error: "Cannot modify a Super Admin" }, { status: 403 });
  }

  const company = await companyRepo.findOne({ where: { id: companyId } });
  if (!company) {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  user.companyId = company.id;
  if (role) user.role = role;
  if (designation !== undefined) user.designation = designation || null;
  if (department !== undefined) user.department = department || null;
  user.status = UserStatus.ACTIVE;
  user.isActive = true;
  await userRepo.save(user);

  try {
    await sendAccessGrantedEmail({
      to: user.email,
      name: user.name ?? "there",
      companyName: company.name,
      loginUrl: `${process.env.AUTH_URL}/login`,
    });
  } catch (emailErr) {
    console.error("[EMAIL] Failed to send access-granted email:", emailErr);
    // Don't fail the request if email fails — access has already been granted
  }

  return NextResponse.json({ message: "Access granted", userId: user.id, companyId: company.id });
}
