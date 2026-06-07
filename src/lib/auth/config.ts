import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { getDataSource } from "@/lib/db/data-source";
import { User, Role } from "@/lib/db/entities/User";

const config: NextAuthConfig = {
  session: { strategy: "jwt" },

  pages: {
    signIn: "/login",
    error: "/login",
  },

  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        let user: User | null;
        try {
          const ds = await getDataSource();
          const userRepo = ds.getRepository(User);
          user = await userRepo.findOne({
            where: { email: credentials.email as string },
          });
        } catch (err) {
          console.error("[auth] authorize: DB lookup failed:", err);
          return null;
        }

        if (!user || !user.password) return null;

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.password,
        );

        if (!isValid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
          companyId: user.companyId,
          onboardingCompleted: user.onboardingCompleted,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id!;
        token.role =
          ((user as Record<string, unknown>).role as Role) ?? Role.USER;
        token.companyId =
          ((user as Record<string, unknown>).companyId as string | null) ??
          null;
        token.onboardingCompleted =
          ((user as Record<string, unknown>).onboardingCompleted as boolean) ??
          false;
        token.image = user.image ?? null;
      }
      return token;
    },

    async session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as Role;
      session.user.companyId = token.companyId as string | null;
      session.user.onboardingCompleted = token.onboardingCompleted as boolean;
      session.user.image = (token.image as string | null) ?? session.user.image;
      return session;
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(config);
