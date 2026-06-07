import NewJoineesTable from "@/components/super-admin/NewJoineesTable";

export const metadata = { title: "New Joinees — KiwiHR Super Admin" };

export default function NewJoineesPage() {
  return (
    <div className="min-h-full bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-8 h-16 flex items-center">
        <div>
          <h1 className="text-base font-semibold text-gray-900">New Joinees</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Grant portal access to users who signed up but aren&apos;t linked to a company yet
          </p>
        </div>
      </header>
      <div className="px-8 py-8 max-w-7xl mx-auto">
        <NewJoineesTable />
      </div>
    </div>
  );
}
