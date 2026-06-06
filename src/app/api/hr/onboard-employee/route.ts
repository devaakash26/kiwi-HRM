import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";
import { Role } from "@/lib/db/entities/User";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const companyId = session.user.companyId;
  if (!companyId) {
    return NextResponse.json({ error: "No company found" }, { status: 400 });
  }

  const body = await req.json();
  const {
    name,
    email,
    phone,
    gender,
    dateOfBirth,
    department,
    designation,
    employmentType,
    joiningDate,
    employeeId,
    bio,
  } = body;

  if (!name || !email) {
    return NextResponse.json({ error: "Name and email are required" }, { status: 400 });
  }

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);

  // Check if email already in use
  const existing = await userRepo.findOne({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  }

  // Generate a temporary password
  const tempPassword = Math.random().toString(36).slice(-8) + "Kiwi@1";
  const hashed = await bcrypt.hash(tempPassword, 10);

  const employee = userRepo.create({
    name,
    email,
    password: hashed,
    phone: phone ?? null,
    designation: designation ?? null,
    department: department ?? null,
    bio: bio ?? null,
    dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
    role: Role.USER,
    companyId,
    isActive: true,
    onboardingCompleted: false,
  });

  await userRepo.save(employee);

  return NextResponse.json(
    {
      id: employee.id,
      name: employee.name,
      email: employee.email,
      designation: employee.designation,
      department: employee.department,
      tempPassword,
    },
    { status: 201 },
  );
}
