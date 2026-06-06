import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDataSource } from "@/lib/db/data-source";
import { User, Role } from "@/lib/db/entities/User";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { firstName, lastName, email, password } = body;

    // Basic validation
    if (!firstName || !email || !password) {
      return NextResponse.json(
        { error: "First name, email and password are required." },
        { status: 400 },
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 },
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email address." },
        { status: 400 },
      );
    }

    const ds = await getDataSource();
    const userRepo = ds.getRepository(User);

    const existing = await userRepo.findOne({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = userRepo.create({
      name: `${firstName} ${lastName ?? ""}`.trim(),
      email,
      password: hashedPassword,
      role: Role.USER,
      image: null,
      googleId: null,
    });

    await userRepo.save(user);

    // Don't expose password or sensitive fields
    return NextResponse.json(
      { message: "Account created successfully.", userId: user.id },
      { status: 201 },
    );
  } catch (error) {
    console.error("[REGISTER]", error);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 },
    );
  }
}
