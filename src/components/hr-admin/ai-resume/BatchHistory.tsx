"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles, Loader2, Clock, Plus, AlertCircle, CheckCircle2, XCircle,
} from "lucide-react";
import BannerCanvas from "./BannerCanvas";

interface BatchSummary {
  id: string;
  title: string | null;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  totalCount: number;
  completedCount: number;
  failedCount: number;
  createdAt: string;
  jdRole: string | null;
}

interface BatchesResponse {
  batches: BatchSummary[];
  total: number;
  page: number;
  limit: number;
  hasActiveJobs: boolean;
}

const LS_KEY = "kiwi_pending_batches";

const STATUS_STYLES: Record<string, { bg: string; color: string; border: string; label: string }> = {
  PENDING: { bg: "#f9fafb", color: "#6b7280", border: "#e5e7eb", label: "Pending" },
  PROCESSING: { bg: "#fffbeb", color: "#92400e", border: "#fde68a", label: "Processing" },
  COMPLETED: { bg: "#f0fdf4", color: "#166534", border: "#bbf7d0", label: "Completed" },
  FAILED: { bg: "#fff1f2", color: "#9f1239", border: "#fecdd3", label: "Failed" },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.PENDING;
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0"
      style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}
    >
      {status === "PROCESSING" && (
        <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: s.color }} />
      )}
      {s.label}
    </span>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function BatchHistory() {
  const [batches, setBatches] = useState<BatchSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [hasActive, setHasActive] = useState(false);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevStatusRef = useRef<Map<string, string>>(new Map());

  const fetchBatches = useCallback(async (p: number, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/hr/ai-resume/batch?page=${p}&limit=20`);
      if (!res.ok) return;
      const data: BatchesResponse = await res.json();
      setBatches(data.batches);
      setTotal(data.total);
      setPage(data.page);
      setHasActive(data.hasActiveJobs);

      // Browser notifications for completed batches
      firePendingNotifications(data.batches);
    } catch { /* ignore */ }
    if (!silent) setLoading(false);
  }, []);

  function firePendingNotifications(current: BatchSummary[]) {
    if (typeof window === "undefined" || Notification.permission !== "granted") return;
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      const pending: Array<{ batchId: string; title: string }> = JSON.parse(raw);
      const remaining = pending.filter((p) => {
        const match = current.find((b) => b.id === p.batchId);
        if (match && (match.status === "COMPLETED" || match.status === "FAILED")) {
          const prev = prevStatusRef.current.get(match.id);
          if (prev && prev !== match.status) {
            new Notification("Batch Analysis Complete", {
              body: `${match.title || "Your batch"} — ${match.completedCount} of ${match.totalCount} resumes analyzed.`,
              icon: "/favicon.ico",
            });
          }
          return false; // remove from pending
        }
        return true;
      });
      localStorage.setItem(LS_KEY, JSON.stringify(remaining));
    } catch { /* ignore */ }

    // Track previous statuses
    const map = new Map<string, string>();
    current.forEach((b) => map.set(b.id, b.status));
    prevStatusRef.current = map;
  }

  useEffect(() => {
    fetchBatches(1);
  }, [fetchBatches]);

  useEffect(() => {
    if (!hasActive) return;
    const poll = () => {
      pollRef.current = setTimeout(async () => {
        await fetchBatches(page, true);
        poll();
      }, 5000);
    };
    poll();
    return () => { if (pollRef.current) clearTimeout(pollRef.current); };
  }, [hasActive, page, fetchBatches]);

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="min-h-full bg-gray-50 p-4 lg:p-6">

      {/* Banner */}
      <div className="rounded-2xl overflow-hidden border border-gray-200/60 shadow-sm mb-6">
        <div className="relative overflow-hidden" style={{ minHeight: "180px" }}>
          <BannerCanvas />
          <div className="relative z-10 flex items-center justify-between gap-10 px-10 py-8">
            <div className="flex flex-col gap-3 min-w-0">
              <div
                className="inline-flex items-center gap-2 w-fit px-3 py-1.5 rounded-md"
                style={{ background: "rgba(255,255,255,0.06)", border: "0.5px solid rgba(255,255,255,0.12)" }}
              >
                <Clock className="w-3 h-3" style={{ color: "rgba(255,255,255,0.4)" }} />
                <span className="text-[11px] font-medium tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.45)" }}>
                  Analysis History
                </span>
              </div>
              <h2 className="text-[27px] font-bold text-white leading-tight tracking-tight">
                Your Batch Analyses
              </h2>
              <p className="text-[13px] leading-relaxed max-w-md" style={{ color: "rgba(255,255,255,0.35)" }}>
                Track the progress of all your bulk resume analyses. View results, download reports, and export CSV.
              </p>
            </div>
            <Link
              href="/dashboard/ai-resume"
              className="hidden lg:inline-flex items-center gap-2 text-[13px] font-semibold px-5 py-2.5 rounded-lg transition-all shrink-0"
              style={{ background: "#fff", color: "#07070e" }}
            >
              <Plus className="w-4 h-4" />
              New Analysis
            </Link>
          </div>
        </div>
      </div>

      {/* List */}
      {loading && batches.length === 0 ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 text-gray-300 animate-spin" />
        </div>
      ) : batches.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200/60 shadow-sm px-10 py-16 text-center">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: "#f3f0ff" }}>
            <Sparkles className="w-6 h-6" style={{ color: "#7c5cf6" }} />
          </div>
          <h3 className="text-[17px] font-bold text-gray-800 mb-2">No analyses yet</h3>
          <p className="text-[13px] text-gray-400 mb-5 max-w-xs mx-auto">
            Start your first bulk resume analysis to see results here.
          </p>
          <Link
            href="/dashboard/ai-resume"
            className="inline-flex items-center gap-2 text-[13px] font-semibold text-white px-5 py-2.5 rounded-lg"
            style={{ background: "#111" }}
          >
            <Sparkles className="w-4 h-4" />
            Start Analysis
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {batches.map((b) => {
            const processed = b.completedCount + b.failedCount;
            const progress = b.totalCount > 0 ? Math.round((processed / b.totalCount) * 100) : 0;
            const isDone = b.status === "COMPLETED" || b.status === "FAILED";
            const StatusIcon = b.status === "COMPLETED" ? CheckCircle2
              : b.status === "FAILED" ? XCircle
              : b.status === "PROCESSING" ? Loader2
              : AlertCircle;

            return (
              <Link
                key={b.id}
                href={`/dashboard/ai-resume/history/${b.id}`}
                className="block bg-white rounded-2xl border border-gray-200/60 shadow-sm hover:shadow-md transition-all group"
              >
                <div className="px-6 py-5">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{ background: "#f5f5f7" }}
                      >
                        <StatusIcon
                          className={`w-4.5 h-4.5 ${b.status === "PROCESSING" ? "animate-spin" : ""}`}
                          style={{
                            color: b.status === "COMPLETED" ? "#166534"
                              : b.status === "FAILED" ? "#9f1239"
                              : b.status === "PROCESSING" ? "#92400e"
                              : "#6b7280",
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[14px] font-semibold text-gray-800 truncate group-hover:text-gray-900 transition-colors">
                          {b.title || "Untitled Batch"}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[12px] text-gray-400">{formatDate(b.createdAt)}</span>
                          {b.jdRole && (
                            <>
                              <span className="text-gray-200">·</span>
                              <span className="text-[12px] text-gray-400 truncate">{b.jdRole}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>

                  {/* Progress bar */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${progress}%`,
                          background: b.status === "FAILED" ? "#f87171"
                            : b.status === "COMPLETED" ? "#4ade80"
                            : "#111",
                        }}
                      />
                    </div>
                    <span className="text-[12px] text-gray-400 tabular-nums shrink-0">
                      {isDone ? `${b.completedCount} analyzed` : `${processed} / ${b.totalCount}`}
                    </span>
                  </div>

                  {b.failedCount > 0 && (
                    <p className="mt-2 text-[11px] text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {b.failedCount} failed
                    </p>
                  )}
                </div>
              </Link>
            );
          })}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => fetchBatches(p)}
                  className="cursor-pointer w-8 h-8 rounded-lg text-[13px] font-medium transition-all"
                  style={
                    p === page
                      ? { background: "#111", color: "#fff" }
                      : { background: "#fff", color: "#6b7280", border: "1px solid #e5e7eb" }
                  }
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
