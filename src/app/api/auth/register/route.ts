import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDataSource } from "@/lib/db/data-source";
import { User, Role } from "@/lib/db/entities/User";
import { sendVerificationEmail } from "@/lib/email/verify";

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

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
    const name = `${firstName} ${lastName ?? ""}`.trim();
    const otp = generateOtp();

    const user = userRepo.create({
      name,
      email,
      password: hashedPassword,
      role: Role.USER,
      image: null,
      googleId: null,
      emailVerified: false,
      emailVerificationOtp: otp,
      emailVerificationOtpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    await userRepo.save(user);

    try {
      await sendVerificationEmail({ to: email, name, otp });
    } catch (emailErr) {
      console.error("[EMAIL] Failed to send verification email:", emailErr);
      // Don't fail the request if email fails — account is created and the
      // user can request a fresh code from the verification page.
    }

    // Don't expose password or sensitive fields
    return NextResponse.json(
      { message: "Account created successfully.", userId: user.id, email: user.email },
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
