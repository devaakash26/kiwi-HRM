import { NextRequest, NextResponse } from "next/server";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";
import { sendVerificationEmail } from "@/lib/email/verify";

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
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

    const otp = generateOtp();
    user.emailVerificationOtp = otp;
    user.emailVerificationOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await userRepo.save(user);

    try {
      await sendVerificationEmail({ to: user.email, name: user.name ?? "there", otp });
    } catch (emailErr) {
      console.error("[EMAIL] Failed to resend verification email:", emailErr);
      return NextResponse.json(
        { error: "Couldn't send the email right now. Please try again shortly." },
        { status: 502 },
      );
    }

    return NextResponse.json({ message: "Verification code resent." }, { status: 200 });
  } catch (error) {
    console.error("[RESEND-VERIFICATION]", error);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
