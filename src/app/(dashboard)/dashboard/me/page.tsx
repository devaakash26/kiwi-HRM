import { auth } from "@/lib/auth/config";
import { redirect } from "next/navigation";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";
import { Company } from "@/lib/db/entities/Company";
import HRTopBar from "@/components/hr-admin/HRTopBar";
import HRSidebar from "@/components/hr-admin/HRSidebar";
import MeProfile from "@/components/hr-admin/MeProfile";

export const metadata = { title: "My Profile — Kiwi HR" };

export default async function MePage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role === "SUPER_ADMIN") redirect("/super-admin");

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);
  const dbUser = await userRepo.findOne({ where: { id: session.user.id } });

  let companyName = "Kiwi HR";
  let company: {
    name: string;
    industry: string | null;
    size: string | null;
    city: string | null;
    country: string | null;
    website: string | null;
  } | null = null;

  if (dbUser?.companyId) {
    const c = await ds.getRepository(Company).findOne({ where: { id: dbUser.companyId } });
    if (c) {
      companyName = c.name.toUpperCase();
      company = { name: c.name, industry: c.industry, size: c.size, city: c.city, country: c.country, website: c.website };
    }
  }

  const profile = {
    id: dbUser?.id ?? session.user.id,
    name: dbUser?.name ?? session.user.name ?? null,
    email: session.user.email ?? dbUser?.email ?? "",
    phone: dbUser?.phone ?? null,
    designation: dbUser?.designation ?? null,
    department: dbUser?.department ?? null,
    dateOfBirth: dbUser?.dateOfBirth ?? null,
    bio: dbUser?.bio ?? null,
    image: dbUser?.image ?? session.user.image ?? null,
    role: dbUser?.role ?? session.user.role,
    status: dbUser?.status ?? "ACTIVE",
    createdAt: dbUser?.createdAt?.toISOString() ?? new Date().toISOString(),
    lastLoginAt: dbUser?.lastLoginAt?.toISOString() ?? null,
    company,
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-gray-50">
      <HRTopBar
        companyName={companyName}
        userName={profile.name}
        userEmail={profile.email}
        userImage={profile.image}
        userRole={profile.role}
      />
      <div className="flex flex-1 overflow-hidden">
        <HRSidebar />
        <div className="flex-1 overflow-auto pb-20 md:pb-0">
          <MeProfile profile={profile} />
        </div>
      </div>
    </div>
  );
}
