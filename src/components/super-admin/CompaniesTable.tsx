"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search, RefreshCw, ChevronLeft, ChevronRight,
  MoreVertical, CheckCircle, Ban, PauseCircle,
  Building2, Globe, Users, MapPin,
} from "lucide-react";

interface CompanyRow {
  id: string;
  name: string;
  slug: string;
  industry: string | null;
  size: string | null;
  city: string | null;
  country: string | null;
  status: string;
  website: string | null;
  createdAt: string;
  employeeCount: number;
}

interface PageData {
  companies: CompanyRow[];
  total: number;
  page: number;
  totalPages: number;
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  INACTIVE: "bg-gray-100 text-gray-500",
  SUSPENDED: "bg-red-100 text-red-600",
};

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function getInitial(name: string) {
  return name.charAt(0).toUpperCase();
}

const BG_COLORS = [
  "bg-indigo-100 text-indigo-700",
  "bg-violet-100 text-violet-700",
  "bg-sky-100 text-sky-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
];

function getBg(name: string) {
  let hash = 0;
  for (const c of name) hash = c.charCodeAt(0) + ((hash << 5) - hash);
  return BG_COLORS[Math.abs(hash) % BG_COLORS.length];
}

export default function CompaniesTable() {
  const [data, setData] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/super-admin/companies?${params}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [page, search, statusFilter]);

  useEffect(() => { fetchCompanies(); }, [fetchCompanies]);
  useEffect(() => { setPage(1); }, [search, statusFilter]);

  async function updateStatus(companyId: string, status: string) {
    setUpdating(companyId);
    setActionMenu(null);
    await fetch("/api/super-admin/companies", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyId, status }),
    });
    await fetchCompanies();
    setUpdating(null);
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-gray-100 px-5 py-4 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-52">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies…"
            className="w-full pl-8 pr-3 h-9 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-lg border border-gray-200 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
        <button
          onClick={fetchCompanies}
          className="h-9 w-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </button>
        {data && (
          <span className="text-xs text-gray-400 ml-auto">{data.total} companies</span>
        )}
      </div>

      {/* Cards grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gray-100" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 bg-gray-100 rounded w-32" />
                  <div className="h-3 bg-gray-100 rounded w-20" />
                </div>
              </div>
              <div className="h-3 bg-gray-100 rounded w-full" />
              <div className="h-3 bg-gray-100 rounded w-3/4" />
            </div>
          ))}
        </div>
      ) : data?.companies.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 py-20 text-center">
          <Building2 size={40} className="mx-auto text-gray-200 mb-3" />
          <p className="text-sm text-gray-400 mb-4">No companies found</p>
          <Link
            href="/super-admin/onboard"
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            Onboard your first HR →
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {data?.companies.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 relative group"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${getBg(c.name)}`}>
                      {getInitial(c.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-gray-900 truncate">{c.name}</p>
                      <p className="text-xs text-gray-400 truncate">{c.industry ?? "—"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[c.status]}`}>
                      {STATUS_LABELS[c.status]}
                    </span>
                    {/* Action menu */}
                    <div className="relative">
                      <button
                        onClick={() => setActionMenu(actionMenu === c.id ? null : c.id)}
                        disabled={updating === c.id}
                        className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <MoreVertical size={14} />
                      </button>
                      {actionMenu === c.id && (
                        <div className="absolute right-0 top-6 z-20 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden w-44">
                          {c.status !== "ACTIVE" && (
                            <button
                              onClick={() => updateStatus(c.id, "ACTIVE")}
                              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-700 hover:bg-gray-50"
                            >
                              <CheckCircle size={13} className="text-green-500" /> Activate
                            </button>
                          )}
                          {c.status !== "SUSPENDED" && (
                            <button
                              onClick={() => updateStatus(c.id, "SUSPENDED")}
                              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-red-600 hover:bg-red-50"
                            >
                              <Ban size={13} /> Suspend
                            </button>
                          )}
                          {c.status !== "INACTIVE" && (
                            <button
                              onClick={() => updateStatus(c.id, "INACTIVE")}
                              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-700 hover:bg-gray-50"
                            >
                              <PauseCircle size={13} className="text-amber-500" /> Deactivate
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Meta */}
                <div className="space-y-2">
                  {(c.city || c.country) && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <MapPin size={11} className="text-gray-400 shrink-0" />
                      {[c.city, c.country].filter(Boolean).join(", ")}
                    </div>
                  )}
                  {c.website && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <Globe size={11} className="text-gray-400 shrink-0" />
                      <a
                        href={c.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate hover:text-indigo-600 transition-colors"
                      >
                        {c.website.replace(/^https?:\/\//, "")}
                      </a>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-50">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Users size={11} className="text-gray-400" />
                    <span>{c.employeeCount} employee{c.employeeCount !== 1 ? "s" : ""}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {c.size && (
                      <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                        {c.size} emp
                      </span>
                    )}
                    <span className="text-[11px] text-gray-400">{formatDate(c.createdAt)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between bg-white rounded-2xl border border-gray-100 px-6 py-3.5">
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
        </>
      )}
    </div>
  );
}
