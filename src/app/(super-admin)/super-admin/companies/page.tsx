import CompaniesTable from "@/components/super-admin/CompaniesTable";
import Link from "next/link";
import { UserPlus } from "lucide-react";

export const metadata = { title: "Companies — KiwiHR Super Admin" };

export default function CompaniesPage() {
  return (
    <div className="min-h-full bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-8 h-16 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-base font-semibold text-gray-900">Companies</h1>
          <p className="text-xs text-gray-400 mt-0.5">All onboarded organisations</p>
        </div>
        <Link
          href="/super-admin/onboard"
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <UserPlus size={15} />
          Onboard HR
        </Link>
      </header>
      <div className="px-8 py-8 max-w-7xl mx-auto">
        <CompaniesTable />
      </div>
    </div>
  );
}
