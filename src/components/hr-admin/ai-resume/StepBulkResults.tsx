"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Sparkles, Loader2, ExternalLink, RefreshCw, Trophy, AlertCircle } from "lucide-react";
import BannerCanvas from "./BannerCanvas";

interface CandidateResult {
  itemId: string;
  evaluationId: string | null;
  resumeFileName: string | null;
  report: {
    trustScore: number;
    verdict: string;
    candidateName: string;
    summary: string;
    strengths: string[];
    weaknesses: string[];
  };
}

interface FailedItem {
  itemId: string;
  resumeFileName: string | null;
  error: string | null;
}

interface BatchStatus {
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
  onReset: () => void;
}

const POLL_INTERVAL_MS = 4000;

function getScoreMeta(score: number) {
  if (score >= 70) return { background: "#f0fdf4", color: "#166534", border: "1px solid #bbf7d0", bar: "#4ade80" };
  if (score >= 50) return { background: "#fffbeb", color: "#92400e", border: "1px solid #fde68a", bar: "#fbbf24" };
  return { background: "#fff1f2", color: "#9f1239", border: "1px solid #fecdd3", bar: "#f87171" };
}

export default function StepBulkResults({ batchId, onReset }: Props) {
  const [data, setData] = useState<BatchStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await fetch(`/api/hr/ai-resume/batch/${batchId}`);
        if (!res.ok) throw new Error("Failed to fetch batch status.");
        const json: BatchStatus = await res.json();
        if (cancelled) return;
        setData(json);
        setError(null);
        if (json.status === "PENDING" || json.status === "PROCESSING") {
          timerRef.current = setTimeout(poll, POLL_INTERVAL_MS);
        }
      } catch {
        if (cancelled) return;
        setError("Couldn't refresh batch status. Retrying…");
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

  return (
    <div className="rounded-2xl overflow-hidden border border-gray-200/60 shadow-sm">

      {/* ── BANNER ────────────────────────────────────────── */}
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
                Ranked Results
              </span>
            </div>
            <h2 className="text-[27px] font-bold text-white leading-tight tracking-tight">
              {isDone ? "Analysis Complete" : "Analyzing Candidates…"}
            </h2>
            <p className="text-[13px] leading-relaxed max-w-md" style={{ color: "rgba(255,255,255,0.35)" }}>
              {isDone
                ? `${data?.candidates.length ?? 0} candidate${(data?.candidates.length ?? 0) === 1 ? "" : "s"} analyzed and ranked by fit. Click any candidate to view their full report.`
                : "Each resume is analyzed individually against your job requirements. This runs in the background — feel free to keep this page open or check back shortly."}
            </p>
          </div>
        </div>
      </div>

      {/* ── BODY ──────────────────────────────────────────── */}
      <div className="bg-white px-10 py-8">

        {/* Progress bar */}
        {data && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[13px] font-medium text-gray-700 flex items-center gap-2">
                {!isDone && <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400" />}
                {data.completedCount + data.failedCount} of {data.totalCount} processed
              </p>
              <p className="text-[12px] text-gray-400 tabular-nums">{progress}%</p>
            </div>
            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-gray-800 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
            {data.failedCount > 0 && (
              <p className="mt-2 text-[12px] text-rose-500 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" /> {data.failedCount} resume{data.failedCount === 1 ? "" : "s"} failed to analyze
              </p>
            )}
          </div>
        )}

        {error && <p className="mb-4 text-[12px] text-gray-500 bg-gray-50 rounded-lg px-4 py-2.5">{error}</p>}

        {!data && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-gray-300 animate-spin" />
          </div>
        )}

        {/* Ranked candidate list */}
        {data && data.candidates.length > 0 && (
          <div className="space-y-2.5">
            {data.candidates.map((c, i) => {
              const meta = getScoreMeta(c.report.trustScore);
              return (
                <Link
                  key={c.itemId}
                  href={c.evaluationId ? `/dashboard/ai-resume/report/${c.evaluationId}` : "#"}
                  className="flex items-center gap-4 rounded-[10px] px-5 py-4 border hover:shadow-sm transition-all group"
                  style={{ background: "#fafafa", borderColor: "#e8eaed" }}
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[12px] font-bold text-gray-400 border bg-white" style={{ borderColor: "#e8eaed" }}>
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <p className="text-[13.5px] font-semibold text-gray-800 truncate">{c.report.candidateName}</p>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md shrink-0" style={meta}>{c.report.verdict}</span>
                    </div>
                    <p className="text-[12px] text-gray-500 mt-1 line-clamp-1">{c.report.summary}</p>
                    {c.resumeFileName && <p className="text-[11px] text-gray-400 mt-0.5 truncate">{c.resumeFileName}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[20px] font-bold text-gray-800 tabular-nums leading-none">{c.report.trustScore}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">/ 100</p>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-gray-300 group-hover:text-gray-500 transition-colors shrink-0" />
                </Link>
              );
            })}
          </div>
        )}

        {isDone && data && data.candidates.length === 0 && (
          <p className="text-[13px] text-gray-400 text-center py-10">No candidates could be analyzed in this batch.</p>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end pt-4 mt-6 border-t border-gray-100">
          <button
            type="button"
            onClick={onReset}
            className="cursor-pointer inline-flex items-center gap-2 text-white text-[13px] font-semibold px-6 py-2.5 rounded-lg transition-all"
            style={{ background: "#111" }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <Sparkles className="w-4 h-4" />
            Start New Analysis
          </button>
        </div>
      </div>
    </div>
  );
}
