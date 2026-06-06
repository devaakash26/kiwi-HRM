"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Pause,
  PlayCircle,
  Ban,
} from "lucide-react";

interface UserRow {
  id: string;
  name: string | null;
  email: string;
  role: string;
  status: string;
  phone: string | null;
  designation: string | null;
  createdAt: string;
  company: { name: string } | null;
}

interface PageData {
  users: UserRow[];
  total: number;
  page: number;
  totalPages: number;
}

const ROLE_COLORS: Record<string, string> = {
  SUPER_ADMIN: "bg-purple-100 text-purple-700",
  ADMIN: "bg-indigo-100 text-indigo-700",
  USER: "bg-gray-100 text-gray-600",
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  INACTIVE: "bg-gray-100 text-gray-500",
  PAUSED: "bg-amber-100 text-amber-700",
};

function getInitials(name: string | null, email: string) {
  if (!name) return email[0].toUpperCase();
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function UsersTable() {
  const [data, setData] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search) params.set("search", search);
    if (role) params.set("role", role);

    const res = await fetch(`/api/super-admin/users?${params}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [page, search, role]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [search, role]);

  async function updateStatus(userId: string, status: string) {
    setUpdating(userId);
    setActionMenu(null);
    await fetch("/api/super-admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, status }),
    });
    await fetchUsers();
    setUpdating(null);
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
        <div className="relative flex-1 max-w-xs">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email…"
            className="w-full pl-8 pr-3 h-9 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="h-9 px-3 rounded-lg border border-gray-200 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All roles</option>
          <option value="SUPER_ADMIN">Super Admin</option>
          <option value="ADMIN">HR Admin</option>
          <option value="USER">User</option>
        </select>
        <button
          onClick={fetchUsers}
          className="h-9 w-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </button>
        {data && (
          <span className="text-xs text-gray-400 ml-auto">
            {data.total} total
          </span>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/50">
              <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">
                User
              </th>
              <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">
                Company
              </th>
              <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">
                Role
              </th>
              <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">
                Status
              </th>
              <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">
                Joined
              </th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <td key={j} className="px-6 py-4">
                      <div className="h-4 bg-gray-100 rounded w-24" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data?.users.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-6 py-16 text-center text-sm text-gray-400"
                >
                  No users found
                </td>
              </tr>
            ) : (
              data?.users.map((u) => (
                <tr
                  key={u.id}
                  className="hover:bg-gray-50/50 transition-colors group"
                >
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-xs font-bold text-indigo-600 shrink-0">
                        {getInitials(u.name, u.email)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 truncate max-w-40">
                          {u.name ?? "—"}
                        </p>
                        <p className="text-xs text-gray-400 truncate max-w-40">
                          {u.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-gray-600 text-xs">
                    {u.company?.name ?? "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${ROLE_COLORS[u.role] ?? "bg-gray-100 text-gray-600"}`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[u.status] ?? "bg-gray-100 text-gray-600"}`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-gray-400">
                    {formatDate(u.createdAt)}
                  </td>
                  <td className="px-4 py-3.5 relative">
                    {u.role !== "SUPER_ADMIN" && (
                      <div className="flex justify-end">
                        <button
                          onClick={() =>
                            setActionMenu(actionMenu === u.id ? null : u.id)
                          }
                          disabled={updating === u.id}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <MoreVertical size={14} />
                        </button>
                        {actionMenu === u.id && (
                          <div className="absolute right-8 top-2 z-20 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden min-w-40">
                            {u.status !== "ACTIVE" && (
                              <button
                                onClick={() => updateStatus(u.id, "ACTIVE")}
                                className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-700 hover:bg-gray-50 transition-colors"
                              >
                                <PlayCircle
                                  size={13}
                                  className="text-green-500"
                                />{" "}
                                Activate
                              </button>
                            )}
                            {u.status !== "PAUSED" && (
                              <button
                                onClick={() => updateStatus(u.id, "PAUSED")}
                                className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-700 hover:bg-gray-50 transition-colors"
                              >
                                <Pause size={13} className="text-amber-500" />{" "}
                                Pause
                              </button>
                            )}
                            {u.status !== "INACTIVE" && (
                              <button
                                onClick={() => updateStatus(u.id, "INACTIVE")}
                                className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-red-600 hover:bg-red-50 transition-colors"
                              >
                                <Ban size={13} /> Deactivate
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-gray-100">
          <span className="text-xs text-gray-400">
            Page {data.page} of {data.totalPages}
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={data.page === 1}
              className="h-8 w-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 transition-colors"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              disabled={data.page === data.totalPages}
              className="h-8 w-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 transition-colors"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
