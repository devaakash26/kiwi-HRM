import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { Role } from "@/lib/db/entities/User";

export async function GET() {
  const session = await auth();

  if (!session) {
    return NextResponse.redirect(new URL("/login", process.env.AUTH_URL!));
  }

  const dest =
    session.user.role === Role.SUPER_ADMIN ? "/super-admin" : "/dashboard";

  return NextResponse.redirect(new URL(dest, process.env.AUTH_URL!));
}
