import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/config";
import { Role } from "@/lib/db/entities/User";
import SuperAdminSidebar from "@/components/super-admin/Sidebar";

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session) redirect("/login");
  if (session.user.role !== Role.SUPER_ADMIN) redirect("/dashboard");

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <SuperAdminSidebar user={session.user} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
