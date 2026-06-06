import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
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
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),

    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const ds = await getDataSource();
        const userRepo = ds.getRepository(User);

        const user = await userRepo.findOne({
          where: { email: credentials.email as string },
        });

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
    async signIn({ user, account }) {
      // Handle Google OAuth — create or link account in our DB
      if (account?.provider === "google") {
        try {
          const ds = await getDataSource();
          const userRepo = ds.getRepository(User);

          let existing = await userRepo.findOne({
            where: { email: user.email! },
          });

          if (!existing) {
            // First time sign-in with Google — create the user
            existing = userRepo.create({
              email: user.email!,
              name: user.name ?? null,
              image: user.image ?? null,
              googleId: account.providerAccountId,
              role: Role.USER,
              password: null,
            });
            await userRepo.save(existing);
          } else if (!existing.googleId) {
            // Existing email/password user — link Google account
            existing.googleId = account.providerAccountId;
            existing.image = user.image ?? existing.image;
            await userRepo.save(existing);
          }

          // Pass DB id & role into the token
          user.id = existing.id;
          (user as Record<string, unknown>).role = existing.role;
          (user as Record<string, unknown>).companyId = existing.companyId;
          (user as Record<string, unknown>).onboardingCompleted =
            existing.onboardingCompleted;
          user.image = existing.image;
        } catch (err) {
          console.error("[AUTH signIn Google]", err);
          return false;
        }
      }
      return true;
    },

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
