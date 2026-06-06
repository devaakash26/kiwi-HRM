import { Role } from "@/lib/db/entities/User";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      companyId: string | null;
      onboardingCompleted: boolean;
      image?: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    role?: Role;
    companyId?: string | null;
    onboardingCompleted?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    companyId: string | null;
    onboardingCompleted: boolean;
    image: string | null;
  }
}
