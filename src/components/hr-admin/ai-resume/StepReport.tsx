"use client";

import { useRef, useState } from "react";
import { Download, RefreshCw, User, Mail, Phone, GraduationCap, Briefcase, Check, X, Sparkles, Send, CheckCircle2 } from "lucide-react";
import BannerCanvas from "./BannerCanvas";

interface AnalysisReport {
  trustScore: number;
  verdict: string;
  candidateName: string;
  candidateEmail: string | null;
  candidatePhone: string | null;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  skillsMatch: Array<{ skill: string; matched: boolean; note: string }>;
  experience: string;
  education: string;
  recommendation: string;
}

interface Props {
  report: AnalysisReport;
  jd: { role: string; skills: string[] };
  onReset: () => void;
}

export type { AnalysisReport };

const STEP_DEFS = [
  { name: "Job Requirements", sub: "Role, skills & description" },
  { name: "Upload Resume", sub: "Candidate PDF document" },
  { name: "View Report", sub: "AI-scored analysis" },
];

function getScoreMeta(score: number) {
  if (score >= 70) return { stroke: "#4ade80", label: "Strong candidate", verdictStyle: { background: "#f0fdf4", color: "#166534", border: "1px solid #bbf7d0" } };
  if (score >= 50) return { stroke: "#fbbf24", label: "Good — recommend interview", verdictStyle: { background: "#fffbeb", color: "#92400e", border: "1px solid #fde68a" } };
  return { stroke: "#f87171", label: "Not a strong match", verdictStyle: { background: "#fff1f2", color: "#9f1239", border: "1px solid #fecdd3" } };
}

function ScoreGauge({ score }: { score: number }) {
  const c = Math.min(100, Math.max(0, score));
  const r = 54, cx2 = 64, cy2 = 68;
  const arcLen = Math.PI * r;
  const filled = (c / 100) * arcLen;
  const d = `M ${cx2 - r} ${cy2} A ${r} ${r} 0 0 1 ${cx2 + r} ${cy2}`;
  const meta = getScoreMeta(c);
  return (
    <svg viewBox="0 0 128 82" className="w-40 shrink-0">
      <path d={d} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" strokeLinecap="round" />
      <path d={d} fill="none" stroke={meta.stroke} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={`${filled} ${arcLen}`} style={{ transition: "stroke-dasharray 1.4s ease-out" }} />
      <text x={cx2} y={cy2 - 14} textAnchor="middle" fill="white" fontSize="26" fontWeight="700" fontFamily="system-ui,sans-serif">{c}</text>
      <text x={cx2} y={cy2 + 4} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9.5" fontFamily="system-ui,sans-serif">/ 100</text>
    </svg>
  );
}

export default function StepReport({ report, jd, onReset }: Props) {
  const reportRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [sending, setSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const meta = getScoreMeta(report.trustScore);
  const matchedCount = report.skillsMatch.filter((s) => s.matched).length;

  const sendToEmail = async () => {
    setSending(true);
    try {
      const res = await fetch("/api/hr/ai-resume/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report, jdRole: jd.role }),
      });
      if (res.ok) {
        setEmailSent(true);
        setTimeout(() => setEmailSent(false), 4000);
      }
    } catch { /* silent */ } finally { setSending(false); }
  };

  const downloadPDF = async () => {
    const el = reportRef.current;
    if (!el) return;
    setDownloading(true);
    try {
      const html2canvas = (await import("html2canvas-pro")).default;
      const { jsPDF } = await import("jspdf");
      const canvas = await html2canvas(el, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const W = 210, pageH = 297;
      const H = (canvas.height * W) / canvas.width;
      let pos = 0, left = H;
      pdf.addImage(imgData, "PNG", 0, pos, W, H);
      left -= pageH;
      while (left > 0) {
        pos = left - H; pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, pos, W, H); left -= pageH;
      }
      pdf.save(`resume-report-${(report.candidateName || "candidate").replace(/\s+/g, "-")}.pdf`);
    } catch { /* silent */ } finally { setDownloading(false); }
  };

  return (
    <div className="space-y-4">
      <div ref={reportRef} className="rounded-2xl overflow-hidden border border-gray-200/60 shadow-sm">

        {/* ── BANNER HEADER ────────────────────────────────── */}
        <div className="relative overflow-hidden" style={{ minHeight: "220px" }}>
          <BannerCanvas />
          <div className="relative z-10 flex items-center justify-between gap-10 px-10 py-9">

            {/* Left: chip + score gauge + verdict */}
            <div className="flex flex-col gap-4 min-w-0">
              <div
                className="inline-flex items-center gap-2 w-fit px-3 py-1.5 rounded-md"
                style={{ background: "rgba(255,255,255,0.06)", border: "0.5px solid rgba(255,255,255,0.12)" }}
              >
                <Sparkles className="w-3 h-3" style={{ color: "rgba(255,255,255,0.4)" }} />
                <span className="text-[11px] font-medium tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.45)" }}>
                  AI Analysis Report
                </span>
              </div>

              <div className="flex items-center gap-6">
                <ScoreGauge score={report.trustScore} />
                <div>
                  <h2 className="text-[22px] font-bold text-white leading-tight mb-1">
                    {report.candidateName || "Candidate"}
                  </h2>
                  <p className="text-[13px] mb-3" style={{ color: "rgba(255,255,255,0.4)" }}>
                    Evaluated for <span style={{ color: "rgba(255,255,255,0.7)", fontWeight: 500 }}>{jd.role}</span>
                  </p>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-[12px] font-semibold px-3 py-1 rounded-full" style={meta.verdictStyle}>
                      {report.verdict}
                    </span>
                    <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.3)" }}>{meta.label}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: step tracker */}
            <div className="hidden lg:flex flex-col gap-0.5 shrink-0">
              {STEP_DEFS.map((s, i) => {
                const isLast = i === STEP_DEFS.length - 1;
                const isActive = isLast;
                return (
                  <div key={i}>
                    <div
                      className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl"
                      style={isActive ? { background: "rgba(255,255,255,0.07)", border: "0.5px solid rgba(255,255,255,0.1)" } : {}}
                    >
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                        style={isActive ? { background: "#fff", color: "#07070e" } : { background: "rgba(255,255,255,0.12)", border: "0.5px solid rgba(255,255,255,0.2)", color: "rgba(255,255,255,.5)" }}
                      >
                        {i + 1}
                      </div>
                      <div style={!isActive ? { opacity: 0.5 } : {}}>
                        <p className="text-[13px] font-medium text-white/80 leading-none">{s.name}</p>
                        <p className="text-[11px] mt-0.5" style={{ color: "rgba(255,255,255,0.28)" }}>{s.sub}</p>
                      </div>
                    </div>
                    {!isLast && <div className="w-px h-3.5 ml-7" style={{ background: "rgba(255,255,255,0.08)" }} />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── CANDIDATE INFO + SUMMARY ─────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-gray-100 bg-white">
          <div className="lg:col-span-2 px-8 py-6">
            <p className="text-[11px] font-medium uppercase tracking-wider mb-4" style={{ color: "#9ca3af", letterSpacing: "1.2px" }}>Candidate Information</p>
            <div className="space-y-3.5">
              {[
                { icon: User, label: "Name", value: report.candidateName || "—" },
                ...(report.candidateEmail ? [{ icon: Mail, label: "Email", value: report.candidateEmail }] : []),
                ...(report.candidatePhone ? [{ icon: Phone, label: "Phone", value: report.candidatePhone }] : []),
                { icon: GraduationCap, label: "Education", value: report.education || "—" },
                { icon: Briefcase, label: "Experience", value: report.experience || "—" },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <Icon className="w-4 h-4 text-gray-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{label}</p>
                    <p className="text-[13px] text-gray-800 mt-0.5 leading-snug">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3 px-8 py-6 flex flex-col">
            <p className="text-[11px] font-medium uppercase tracking-wider mb-3" style={{ color: "#9ca3af", letterSpacing: "1.2px" }}>Profile Summary</p>
            <p className="text-[13.5px] text-gray-600 leading-relaxed flex-1">{report.summary}</p>
            <div className="grid grid-cols-3 gap-3 mt-5">
              {[
                { val: report.trustScore, label: "Trust Score" },
                { val: matchedCount, label: "Skills Matched" },
                { val: report.strengths.length, label: "Strengths" },
              ].map(({ val, label }) => (
                <div key={label} className="rounded-xl px-4 py-3 text-center" style={{ background: "#fafafa", border: "1px solid #f1f3f5" }}>
                  <p className="text-xl font-bold text-gray-900">{val}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="h-px bg-gray-100" />

        {/* ── STRENGTHS + WEAKNESSES ───────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-gray-100 bg-white">
          <div className="px-8 py-6">
            <p className="text-[11px] font-medium uppercase tracking-wider mb-4" style={{ color: "#9ca3af", letterSpacing: "1.2px" }}>Strengths</p>
            <ul className="space-y-2.5">
              {report.strengths.length > 0
                ? report.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <Check className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                      <p className="text-[13px] text-gray-600 leading-relaxed">{s}</p>
                    </li>
                  ))
                : <p className="text-[13px] text-gray-400">No strengths identified.</p>}
            </ul>
          </div>
          <div className="px-8 py-6">
            <p className="text-[11px] font-medium uppercase tracking-wider mb-4" style={{ color: "#9ca3af", letterSpacing: "1.2px" }}>Areas of Concern</p>
            <ul className="space-y-2.5">
              {report.weaknesses.length > 0
                ? report.weaknesses.map((w, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <X className="w-3.5 h-3.5 text-gray-300 shrink-0 mt-0.5" />
                      <p className="text-[13px] text-gray-600 leading-relaxed">{w}</p>
                    </li>
                  ))
                : <p className="text-[13px] text-gray-400">No concerns identified.</p>}
            </ul>
          </div>
        </div>

        <div className="h-px bg-gray-100" />

        {/* ── SKILLS MATCH ─────────────────────────────────── */}
        <div className="bg-white px-8 py-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[11px] font-medium uppercase tracking-wider" style={{ color: "#9ca3af", letterSpacing: "1.2px" }}>Skills Match</p>
            <span className="text-[12px] text-gray-400">{matchedCount} / {report.skillsMatch.length} matched</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: "1px solid #f1f3f5" }}>
                  <th className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider pb-2.5 pr-6">Skill</th>
                  <th className="text-center text-[10px] font-semibold text-gray-400 uppercase tracking-wider pb-2.5 px-4 w-20">Status</th>
                  <th className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider pb-2.5 pl-4">Assessment</th>
                </tr>
              </thead>
              <tbody>
                {report.skillsMatch.map((s, i) => (
                  <tr key={i} style={{ borderBottom: i < report.skillsMatch.length - 1 ? "1px solid #f9fafb" : "none" }}>
                    <td className="py-3 pr-6">
                      <span className="text-[13px] font-semibold text-gray-700">{s.skill}</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full" style={{ background: "#f5f5f7" }}>
                        {s.matched ? <Check className="w-3.5 h-3.5 text-gray-500" /> : <X className="w-3.5 h-3.5 text-gray-300" />}
                      </span>
                    </td>
                    <td className="py-3 pl-4">
                      <span className="text-[12px] text-gray-500 leading-relaxed">{s.note}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="h-px bg-gray-100" />

        {/* ── RECOMMENDATION ───────────────────────────────── */}
        <div className="bg-white px-8 py-6">
          <p className="text-[11px] font-medium uppercase tracking-wider mb-3" style={{ color: "#9ca3af", letterSpacing: "1.2px" }}>Recruiter Recommendation</p>
          <div className="rounded-xl px-5 py-4" style={{ background: "#fafafa", border: "1px solid #f1f3f5" }}>
            <p className="text-[13.5px] text-gray-600 leading-relaxed">{report.recommendation}</p>
          </div>
        </div>
      </div>

      {/* ── ACTIONS ──────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 pb-2">
        <button
          type="button"
          onClick={onReset}
          className="cursor-pointer inline-flex items-center gap-2 text-[13px] font-medium text-gray-600 hover:text-gray-900 px-5 py-2.5 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
        >
          <RefreshCw className="w-4 h-4" /> Analyze Another
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={sendToEmail}
            disabled={sending || emailSent}
            className="cursor-pointer inline-flex items-center gap-2 text-[13px] font-medium px-5 py-2.5 rounded-lg border transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={
              emailSent
                ? { borderColor: "#bbf7d0", background: "#f0fdf4", color: "#166534" }
                : { borderColor: "#e5e7eb", background: "#fff", color: "#374151" }
            }
          >
            {emailSent ? (
              <><CheckCircle2 className="w-4 h-4" /> Email sent</>
            ) : sending ? (
              <><Send className="w-4 h-4 animate-pulse" /> Sending…</>
            ) : (
              <><Send className="w-4 h-4" /> Re-send Email</>
            )}
          </button>

          <button
            type="button"
            onClick={downloadPDF}
            disabled={downloading}
            className="cursor-pointer inline-flex items-center gap-2 text-[13px] font-semibold text-white px-5 py-2.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: "#111" }}
          >
            <Download className="w-4 h-4" />
            {downloading ? "Generating…" : "Download PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
