"use client";

import Link from "next/link";
import {
  Building2,
  Users,
  UserCheck,
  Shield,
  ArrowUpRight,
  UserPlus,
  Clock,
} from "lucide-react";

interface Stats {
  totalUsers: number;
  totalCompanies: number;
  activeUsers: number;
  totalAdmins: number;
}

interface RecentCompany {
  id: string;
  name: string;
  industry: string | null;
  status: string;
  createdAt: string;
}

interface RecentUser {
  id: string;
  name: string | null;
  email: string;
  role: string;
  status: string;
  createdAt: string;
  company: { name: string } | null;
}

interface Props {
  userName: string;
  stats: Stats;
  recentCompanies: RecentCompany[];
  recentUsers: RecentUser[];
}

function StatCard({
  label,
  value,
  icon: Icon,
  color,
  href,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
    >
      <div className="flex items-start justify-between mb-4">
        <div
          className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}
        >
          <Icon size={18} className="text-white" />
        </div>
        <ArrowUpRight
          size={16}
          className="text-gray-300 group-hover:text-gray-500 transition-colors"
        />
      </div>
      <p className="text-3xl font-bold text-gray-900 tabular-nums">
        {value.toLocaleString()}
      </p>
      <p className="text-sm text-gray-500 mt-1">{label}</p>
    </Link>
  );
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name: string | null) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const roleColors: Record<string, string> = {
  SUPER_ADMIN: "bg-purple-100 text-purple-700",
  ADMIN: "bg-indigo-100 text-indigo-700",
  USER: "bg-gray-100 text-gray-600",
};

const statusColors: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  INACTIVE: "bg-gray-100 text-gray-500",
  PAUSED: "bg-amber-100 text-amber-700",
};

export default function DashboardShell({
  userName,
  stats,
  recentCompanies,
  recentUsers,
}: Props) {
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="min-h-full bg-gray-50">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-100 px-8 h-16 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-base font-semibold text-gray-900">
            {greeting}, {userName.split(" ")[0]} 👋
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <Link
          href="/super-admin/onboard"
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <UserPlus size={15} />
          Onboard HR
        </Link>
      </header>

      <div className="px-8 py-8 max-w-7xl mx-auto space-y-8">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Companies"
            value={stats.totalCompanies}
            icon={Building2}
            color="bg-indigo-500"
            href="/super-admin/companies"
          />
          <StatCard
            label="Total Users"
            value={stats.totalUsers}
            icon={Users}
            color="bg-sky-500"
            href="/super-admin/users"
          />
          <StatCard
            label="Active Users"
            value={stats.activeUsers}
            icon={UserCheck}
            color="bg-emerald-500"
            href="/super-admin/users?status=ACTIVE"
          />
          <StatCard
            label="HR Admins"
            value={stats.totalAdmins}
            icon={Shield}
            color="bg-violet-500"
            href="/super-admin/users?role=ADMIN"
          />
        </div>

        {/* Recent activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Companies */}
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
              <h2 className="text-sm font-semibold text-gray-900">
                Recent Companies
              </h2>
              <Link
                href="/super-admin/companies"
                className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
              >
                View all
              </Link>
            </div>
            {recentCompanies.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <Building2 size={32} className="mx-auto text-gray-200 mb-3" />
                <p className="text-sm text-gray-400">
                  No companies onboarded yet
                </p>
                <Link
                  href="/super-admin/onboard"
                  className="mt-3 inline-block text-xs text-indigo-600 font-medium hover:underline"
                >
                  Onboard your first HR →
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-gray-50">
                {recentCompanies.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center gap-4 px-6 py-3.5 hover:bg-gray-50/50 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                      <span className="text-indigo-600 font-bold text-xs">
                        {c.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {c.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {c.industry ?? "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-gray-400 shrink-0">
                      <Clock size={11} />
                      {formatDate(c.createdAt)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recent Users */}
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
              <h2 className="text-sm font-semibold text-gray-900">
                Recent Users
              </h2>
              <Link
                href="/super-admin/users"
                className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
              >
                View all
              </Link>
            </div>
            {recentUsers.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <Users size={32} className="mx-auto text-gray-200 mb-3" />
                <p className="text-sm text-gray-400">No users yet</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-50">
                {recentUsers.map((u) => (
                  <li
                    key={u.id}
                    className="flex items-center gap-3 px-6 py-3.5 hover:bg-gray-50/50 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0 text-xs font-bold text-gray-500">
                      {getInitials(u.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {u.name ?? u.email}
                      </p>
                      <p className="text-xs text-gray-400 truncate">
                        {u.company?.name ?? "No company"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${roleColors[u.role] ?? "bg-gray-100 text-gray-500"}`}
                      >
                        {u.role}
                      </span>
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${statusColors[u.status] ?? "bg-gray-100 text-gray-500"}`}
                      >
                        {u.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
