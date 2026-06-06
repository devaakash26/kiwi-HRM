import UsersTable from "@/components/super-admin/UsersTable";

export const metadata = { title: "Users — KiwiHR Super Admin" };

export default function UsersPage() {
  return (
    <div className="min-h-full bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-8 h-16 flex items-center">
        <div>
          <h1 className="text-base font-semibold text-gray-900">Users</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Manage all users across companies
          </p>
        </div>
      </header>
      <div className="px-8 py-8 max-w-7xl mx-auto">
        <UsersTable />
      </div>
    </div>
  );
}
