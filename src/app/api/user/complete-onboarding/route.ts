import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { name, dateOfBirth, phone, designation, department, bio, image } =
    body;

  if (!name?.trim()) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);

  const user = await userRepo.findOne({ where: { id: session.user.id } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  user.name = name.trim();
  if (dateOfBirth) user.dateOfBirth = dateOfBirth;
  if (phone) user.phone = phone.trim();
  if (designation) user.designation = designation.trim();
  if (department) user.department = department.trim();
  if (bio) user.bio = bio.trim();
  if (image) user.image = image.trim();
  user.onboardingCompleted = true;

  await userRepo.save(user);

  return NextResponse.json({ ok: true });
}
