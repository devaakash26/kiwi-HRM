"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import Link from "next/link";
import {
  Download, ArrowLeft, Sparkles, Loader2, ExternalLink, Trophy,
  AlertCircle, Search, Filter, ChevronDown, Users, CheckCircle2, XCircle,
} from "lucide-react";
import BannerCanvas from "./BannerCanvas";

interface CandidateResult {
  itemId: string;
  evaluationId: string | null;
  resumeFileName: string | null;
  report: {
    trustScore: number;
    verdict: string;
    candidateName: string;
    candidateEmail: string | null;
    candidatePhone: string | null;
    summary: string;
    strengths: string[];
    weaknesses: string[];
    experience: string;
    education: string;
  };
}

interface FailedItem {
  itemId: string;
  resumeFileName: string | null;
  error: string | null;
}

interface BatchData {
  batchId: string;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  totalCount: number;
  completedCount: number;
  failedCount: number;
  candidates: CandidateResult[];
  failed: FailedItem[];
}

interface Props {
  batchId: string;
}

type SortKey = "score" | "name" | "verdict";
type SortDir = "asc" | "desc";
type VerdictFilter = "all" | "Strong Match" | "Moderate Match" | "Weak Match";

const POLL_INTERVAL_MS = 4000;

function getScoreMeta(score: number) {
  if (score >= 70) return { bg: "#f0fdf4", color: "#166534", border: "#bbf7d0", bar: "#4ade80" };
  if (score >= 50) return { bg: "#fffbeb", color: "#92400e", border: "#fde68a", bar: "#fbbf24" };
  return { bg: "#fff1f2", color: "#9f1239", border: "#fecdd3", bar: "#f87171" };
}

function StatCard({ value, label, accent }: { value: string | number; label: string; accent?: string }) {
  return (
    <div className="rounded-xl px-5 py-4 text-center" style={{ background: "#fafafa", border: "1px solid #f1f3f5" }}>
      <p className="text-[22px] font-bold tabular-nums" style={{ color: accent || "#111" }}>{value}</p>
      <p className="text-[11px] text-gray-400 mt-0.5">{label}</p>
    </div>
  );
}

export default function BatchDetail({ batchId }: Props) {
  const [data, setData] = useState<BatchData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Table state
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>("all");
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/hr/ai-resume/batch/${batchId}`);
        if (!res.ok) throw new Error("Failed to fetch.");
        const json: BatchData = await res.json();
        if (cancelled) return;
        setData(json);
        setError(null);
        if (json.status === "PENDING" || json.status === "PROCESSING") {
          timerRef.current = setTimeout(poll, POLL_INTERVAL_MS);
        }
      } catch {
        if (cancelled) return;
        setError("Couldn't load batch data. Retrying…");
        timerRef.current = setTimeout(poll, POLL_INTERVAL_MS);
      }
    };
    poll();
    return () => { cancelled = true; if (timerRef.current) clearTimeout(timerRef.current); };
  }, [batchId]);

  const isDone = data?.status === "COMPLETED" || data?.status === "FAILED";
  const progress = data && data.totalCount > 0
    ? Math.round(((data.completedCount + data.failedCount) / data.totalCount) * 100)
    : 0;

  const avgScore = useMemo(() => {
    if (!data || data.candidates.length === 0) return 0;
    const sum = data.candidates.reduce((acc, c) => acc + (c.report.trustScore ?? 0), 0);
    return Math.round(sum / data.candidates.length);
  }, [data]);

  const topCandidate = useMemo(() => {
    if (!data || data.candidates.length === 0) return null;
    return data.candidates[0]; // already sorted by score desc from API
  }, [data]);

  // Filtered + sorted candidates
  const filteredCandidates = useMemo(() => {
    if (!data) return [];
    let list = [...data.candidates];

    if (verdictFilter !== "all") {
      list = list.filter((c) => c.report.verdict === verdictFilter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((c) =>
        c.report.candidateName?.toLowerCase().includes(q) ||
        c.resumeFileName?.toLowerCase().includes(q),
      );
    }

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "score") cmp = (a.report.trustScore ?? 0) - (b.report.trustScore ?? 0);
      else if (sortKey === "name") cmp = (a.report.candidateName ?? "").localeCompare(b.report.candidateName ?? "");
      else if (sortKey === "verdict") cmp = (a.report.verdict ?? "").localeCompare(b.report.verdict ?? "");
      return sortDir === "desc" ? -cmp : cmp;
    });

    return list;
  }, [data, verdictFilter, search, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else { setSortKey(key); setSortDir("desc"); }
  };

  const downloadCSV = async () => {
    setDownloading(true);
    try {
      const res = await fetch(`/api/hr/ai-resume/batch/${batchId}/csv`);
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `batch-report-${batchId}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { /* ignore */ }
    setDownloading(false);
  };

  const sortArrow = (key: SortKey) => {
    if (sortKey !== key) return "";
    return sortDir === "desc" ? " ↓" : " ↑";
  };

  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="rounded-2xl overflow-hidden border border-gray-200/60 shadow-sm">
        <div className="relative overflow-hidden" style={{ minHeight: "200px" }}>
          <BannerCanvas />
          <div className="relative z-10 flex items-center justify-between gap-10 px-10 py-9">
            <div className="flex flex-col gap-3 min-w-0">
              <div
                className="inline-flex items-center gap-2 w-fit px-3 py-1.5 rounded-md"
                style={{ background: "rgba(255,255,255,0.06)", border: "0.5px solid rgba(255,255,255,0.12)" }}
              >
                <Trophy className="w-3 h-3" style={{ color: "rgba(255,255,255,0.4)" }} />
                <span className="text-[11px] font-medium tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.45)" }}>
                  Batch Analysis
                </span>
              </div>
              <h2 className="text-[27px] font-bold text-white leading-tight tracking-tight">
                {isDone ? "Analysis Complete" : "Analyzing Candidates…"}
              </h2>
              <p className="text-[13px] leading-relaxed max-w-md" style={{ color: "rgba(255,255,255,0.35)" }}>
                {isDone
                  ? `${data?.candidates.length ?? 0} candidate${(data?.candidates.length ?? 0) === 1 ? "" : "s"} analyzed and ranked by fit.`
                  : "Each resume is analyzed individually. Results appear as they complete."}
              </p>
            </div>

            {isDone && data && data.candidates.length > 0 && (
              <button
                type="button"
                onClick={downloadCSV}
                disabled={downloading}
                className="cursor-pointer hidden lg:inline-flex items-center gap-2 text-[13px] font-semibold px-5 py-2.5 rounded-lg transition-all disabled:opacity-40 shrink-0"
                style={{ background: "#fff", color: "#07070e" }}
              >
                <Download className="w-4 h-4" />
                {downloading ? "Downloading…" : "Export CSV"}
              </button>
            )}
          </div>
        </div>

        {/* Progress bar */}
        {data && (
          <div className="bg-white px-10 py-5 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[13px] font-medium text-gray-700 flex items-center gap-2">
                {!isDone && <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400" />}
                {data.completedCount + data.failedCount} of {data.totalCount} processed
              </p>
              <p className="text-[12px] text-gray-400 tabular-nums">{progress}%</p>
            </div>
            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${progress}%`,
                  background: data.status === "FAILED" ? "#f87171" : "#111",
                }}
              />
            </div>
            {data.failedCount > 0 && (
              <p className="mt-2 text-[12px] text-rose-500 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                {data.failedCount} resume{data.failedCount === 1 ? "" : "s"} failed
              </p>
            )}
          </div>
        )}
      </div>

      {error && <p className="text-[12px] text-gray-500 bg-gray-50 rounded-lg px-4 py-2.5">{error}</p>}

      {!data && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 text-gray-300 animate-spin" />
        </div>
      )}

      {/* Stats cards */}
      {data && data.candidates.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <StatCard value={data.totalCount} label="Total Resumes" />
          <StatCard value={data.completedCount} label="Completed" accent="#166534" />
          <StatCard value={data.failedCount} label="Failed" accent={data.failedCount > 0 ? "#9f1239" : undefined} />
          <StatCard value={avgScore} label="Avg Score" />
          <StatCard
            value={topCandidate?.report.candidateName ?? "—"}
            label={`Top: ${topCandidate?.report.trustScore ?? 0}/100`}
          />
        </div>
      )}

      {/* Candidate Table */}
      {data && data.candidates.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200/60 shadow-sm overflow-hidden">
          {/* Toolbar */}
          <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div
                className="flex items-center gap-2 rounded-lg px-3 py-2 flex-1 max-w-xs"
                style={{ background: "#fafafa", border: "1px solid #e8eaed" }}
              >
                <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search candidates…"
                  className="bg-transparent border-none outline-none text-[13px] text-gray-800 w-full"
                />
              </div>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setFilterOpen(!filterOpen)}
                className="cursor-pointer inline-flex items-center gap-1.5 text-[12px] font-medium px-3 py-2 rounded-lg transition-colors"
                style={{ background: verdictFilter !== "all" ? "#f3f0ff" : "#fafafa", border: `1px solid ${verdictFilter !== "all" ? "#ddd6fe" : "#e8eaed"}`, color: verdictFilter !== "all" ? "#5b21b6" : "#6b7280" }}
              >
                <Filter className="w-3.5 h-3.5" />
                {verdictFilter === "all" ? "All Verdicts" : verdictFilter}
                <ChevronDown className="w-3 h-3" />
              </button>
              {filterOpen && (
                <div
                  className="absolute right-0 top-full mt-1 bg-white rounded-lg border shadow-lg py-1 z-10 min-w-[160px]"
                  style={{ borderColor: "#e8eaed" }}
                >
                  {(["all", "Strong Match", "Moderate Match", "Weak Match"] as VerdictFilter[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => { setVerdictFilter(v); setFilterOpen(false); }}
                      className="cursor-pointer w-full text-left px-3 py-2 text-[13px] hover:bg-gray-50 transition-colors"
                      style={{ color: v === verdictFilter ? "#5b21b6" : "#374151", fontWeight: v === verdictFilter ? 600 : 400 }}
                    >
                      {v === "all" ? "All Verdicts" : v}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <span className="text-[12px] text-gray-400 shrink-0">
              {filteredCandidates.length} candidate{filteredCandidates.length === 1 ? "" : "s"}
            </span>

            {/* Mobile CSV button */}
            {isDone && (
              <button
                type="button"
                onClick={downloadCSV}
                disabled={downloading}
                className="cursor-pointer lg:hidden inline-flex items-center gap-1.5 text-[12px] font-semibold text-white px-3 py-2 rounded-lg disabled:opacity-40"
                style={{ background: "#111" }}
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: "1px solid #f1f3f5" }}>
                  <th className="text-center text-[10px] font-semibold text-gray-400 uppercase tracking-wider py-3 px-4 w-12">#</th>
                  <th
                    className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider py-3 px-4 cursor-pointer hover:text-gray-600 transition-colors select-none"
                    onClick={() => handleSort("name")}
                  >
                    Candidate{sortArrow("name")}
                  </th>
                  <th
                    className="text-center text-[10px] font-semibold text-gray-400 uppercase tracking-wider py-3 px-4 w-20 cursor-pointer hover:text-gray-600 transition-colors select-none"
                    onClick={() => handleSort("score")}
                  >
                    Score{sortArrow("score")}
                  </th>
                  <th
                    className="text-center text-[10px] font-semibold text-gray-400 uppercase tracking-wider py-3 px-4 cursor-pointer hover:text-gray-600 transition-colors select-none"
                    onClick={() => handleSort("verdict")}
                  >
                    Verdict{sortArrow("verdict")}
                  </th>
                  <th className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider py-3 px-4 hidden lg:table-cell">Email</th>
                  <th className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider py-3 px-4 hidden xl:table-cell">Phone</th>
                  <th className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider py-3 px-4 hidden lg:table-cell">File</th>
                  <th className="text-center text-[10px] font-semibold text-gray-400 uppercase tracking-wider py-3 px-4 w-16"></th>
                </tr>
              </thead>
              <tbody>
                {filteredCandidates.map((c, i) => {
                  const meta = getScoreMeta(c.report.trustScore);
                  return (
                    <tr
                      key={c.itemId}
                      className="hover:bg-gray-50/50 transition-colors"
                      style={{ borderBottom: i < filteredCandidates.length - 1 ? "1px solid #f9fafb" : "none" }}
                    >
                      <td className="py-3.5 px-4 text-center">
                        <span className="text-[12px] font-medium text-gray-400">{i + 1}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-[13px] font-semibold text-gray-800 truncate max-w-[200px]">
                          {c.report.candidateName || "Unknown"}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className="inline-block text-[13px] font-bold tabular-nums px-2.5 py-0.5 rounded-md"
                          style={{ background: meta.bg, color: meta.color, border: `1px solid ${meta.border}` }}
                        >
                          {c.report.trustScore}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                          style={{ background: meta.bg, color: meta.color, border: `1px solid ${meta.border}` }}
                        >
                          {c.report.verdict}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 hidden lg:table-cell">
                        <span className="text-[12px] text-gray-500 truncate max-w-[180px] block">
                          {c.report.candidateEmail || "—"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 hidden xl:table-cell">
                        <span className="text-[12px] text-gray-500">{c.report.candidatePhone || "—"}</span>
                      </td>
                      <td className="py-3.5 px-4 hidden lg:table-cell">
                        <span className="text-[11px] text-gray-400 truncate max-w-[150px] block">
                          {c.resumeFileName || "—"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {c.evaluationId ? (
                          <Link
                            href={`/dashboard/ai-resume/report/${c.evaluationId}`}
                            className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1.5 rounded-lg transition-all hover:bg-gray-100"
                            style={{ color: "#6b7280" }}
                          >
                            View <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : (
                          <span className="text-[11px] text-gray-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredCandidates.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-[13px] text-gray-400">No candidates match your filters.</p>
            </div>
          )}
        </div>
      )}

      {/* Failed items */}
      {data && data.failed.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200/60 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <p className="text-[13px] font-semibold text-gray-700 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-400" />
              Failed Analyses ({data.failed.length})
            </p>
          </div>
          <div className="divide-y divide-gray-50">
            {data.failed.map((f) => (
              <div key={f.itemId} className="px-6 py-3 flex items-center gap-3">
                <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-gray-700 truncate">{f.resumeFileName || "Unknown file"}</p>
                  {f.error && (
                    <p className="text-[11px] text-gray-400 truncate mt-0.5">{f.error}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isDone && data && data.candidates.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200/60 shadow-sm px-10 py-16 text-center">
          <Users className="w-8 h-8 text-gray-300 mx-auto mb-3" />
          <p className="text-[13px] text-gray-400">No candidates could be analyzed in this batch.</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between gap-3 pb-2">
        <Link
          href="/dashboard/ai-resume/history"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-gray-600 hover:text-gray-900 px-5 py-2.5 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
        >
          <ArrowLeft className="w-4 h-4" /> Back to History
        </Link>

        <div className="flex items-center gap-2.5">
          {isDone && data && data.candidates.length > 0 && (
            <button
              type="button"
              onClick={downloadCSV}
              disabled={downloading}
              className="cursor-pointer inline-flex items-center gap-2 text-[13px] font-semibold text-white px-5 py-2.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: "#111" }}
            >
              <Download className="w-4 h-4" />
              {downloading ? "Downloading…" : "Download CSV"}
            </button>
          )}

          <Link
            href="/dashboard/ai-resume"
            className="inline-flex items-center gap-2 text-[13px] font-semibold text-white px-5 py-2.5 rounded-lg"
            style={{ background: "#111" }}
          >
            <Sparkles className="w-4 h-4" />
            New Analysis
          </Link>
        </div>
      </div>
    </div>
  );
}
