import { NextRequest, NextResponse } from "next/server";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, otp } = body;

    if (!email || !otp) {
      return NextResponse.json(
        { error: "Email and verification code are required." },
        { status: 400 },
      );
    }

    const ds = await getDataSource();
    const userRepo = ds.getRepository(User);

    const user = await userRepo.findOne({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (user.emailVerified) {
      return NextResponse.json({ message: "Email already verified." }, { status: 200 });
    }

    if (
      !user.emailVerificationOtp ||
      !user.emailVerificationOtpExpiresAt ||
      user.emailVerificationOtpExpiresAt.getTime() < Date.now()
    ) {
      return NextResponse.json(
        { error: "This code has expired. Please request a new one." },
        { status: 410 },
      );
    }

    if (user.emailVerificationOtp !== String(otp).trim()) {
      return NextResponse.json({ error: "Incorrect verification code." }, { status: 400 });
    }

    user.emailVerified = true;
    user.emailVerificationOtp = null;
    user.emailVerificationOtpExpiresAt = null;
    await userRepo.save(user);

    return NextResponse.json({ message: "Email verified successfully." }, { status: 200 });
  } catch (error) {
    console.error("[VERIFY-EMAIL]", error);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
