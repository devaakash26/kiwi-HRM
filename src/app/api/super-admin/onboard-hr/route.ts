import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User, Role, UserStatus } from "@/lib/db/entities/User";
import { Company, CompanyStatus } from "@/lib/db/entities/Company";
import { sendOnboardHREmail } from "@/lib/email/onboard";

function generateTempPassword(length = 12): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#";
  return Array.from({ length }, () =>
    chars.charAt(Math.floor(Math.random() * chars.length)),
  ).join("");
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== Role.SUPER_ADMIN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const {
    // HR Admin details
    hrName,
    hrEmail,
    hrPhone,
    hrDesignation,
    // Company details
    companyName,
    companyWebsite,
    companyIndustry,
    companySize,
    companyAddress,
    companyCity,
    companyCountry,
    companyDescription,
  } = body;

  if (!hrName || !hrEmail || !companyName) {
    return NextResponse.json(
      { error: "hrName, hrEmail, and companyName are required" },
      { status: 400 },
    );
  }

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);
  const companyRepo = ds.getRepository(Company);

  try {
    // Check if email already exists
    const existing = await userRepo.findOne({ where: { email: hrEmail } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 },
      );
    }

    // Generate a unique slug for the company
    let slug = slugify(companyName);
    const slugExists = await companyRepo.findOne({ where: { slug } });
    if (slugExists) slug = `${slug}-${Date.now()}`;

    const tempPassword = generateTempPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, 12);

    // Create company
    const company = companyRepo.create({
      name: companyName,
      slug,
      website: companyWebsite || null,
      industry: companyIndustry || null,
      size: companySize || null,
      address: companyAddress || null,
      city: companyCity || null,
      country: companyCountry || null,
      description: companyDescription || null,
      status: CompanyStatus.ACTIVE,
    });
    await companyRepo.save(company);

    // Create HR admin user
    const hrUser = userRepo.create({
      name: hrName,
      email: hrEmail,
      password: hashedPassword,
      phone: hrPhone || null,
      designation: hrDesignation || "HR Administrator",
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      isActive: true,
      companyId: company.id,
      googleId: null,
      image: null,
    });
    await userRepo.save(hrUser);

    // Send onboarding email
    try {
      await sendOnboardHREmail({
        to: hrEmail,
        hrName,
        companyName,
        tempPassword,
        loginUrl: `${process.env.AUTH_URL}/login`,
      });
    } catch (emailErr) {
      console.error("[EMAIL] Failed to send onboarding email:", emailErr);
    }

    return NextResponse.json(
      {
        message: "HR Admin onboarded successfully",
        companyId: company.id,
        userId: hrUser.id,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("[ONBOARD_HR] Error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
