"use client";

import { useRef, useState } from "react";
import {
  Download,
  RefreshCw,
  User,
  Mail,
  Phone,
  GraduationCap,
  Briefcase,
  Check,
  X,
} from "lucide-react";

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

function getScoreConfig(score: number) {
  if (score >= 70) {
    return {
      stroke: "#1f2937", // gray-800
      text: "text-gray-900",
      label: "Strong candidate",
      bg: "bg-gray-50",
    };
  }
  if (score >= 50) {
    return {
      stroke: "#374151", // gray-700
      text: "text-gray-700",
      label: "Good, recommend interview",
      bg: "bg-gray-50",
    };
  }
  return {
    stroke: "#6b7280", // gray-500
    text: "text-gray-500",
    label: "Not a strong match",
    bg: "bg-gray-50",
  };
}

function ScoreGauge({ score }: { score: number }) {
  const config = getScoreConfig(score);
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.min(100, Math.max(0, score));
  const dashOffset = circumference - (clampedScore / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-[120px] h-[120px]">
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full -rotate-90"
        >
          {/* Background circle */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#f3f4f6"
            strokeWidth="8"
          />
          {/* Score arc */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={config.stroke}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        {/* Score number */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-2xl font-bold tabular-nums ${config.text}`}>
            {clampedScore}
          </span>
          <span className="text-[10px] text-gray-400 font-medium">/ 100</span>
        </div>
      </div>
      <span className="text-xs font-medium text-gray-500">{config.label}</span>
    </div>
  );
}

export default function StepReport({ report, jd, onReset }: Props) {
  const reportRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const downloadPDF = async () => {
    const element = reportRef.current;
    if (!element) return;
    setDownloading(true);

    try {
      const html2canvas = (await import("html2canvas-pro")).default;
      const jsPDF = (await import("jspdf")).default;

      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let position = 0;
      let heightLeft = imgHeight;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= 297;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= 297;
      }

      pdf.save(
        `resume-report-${report.candidateName || "candidate"}.pdf`
      );
    } catch {
      // PDF generation failed silently
    } finally {
      setDownloading(false);
    }
  };

  const scoreConfig = getScoreConfig(report.trustScore);
  const matchedCount = report.skillsMatch.filter((s) => s.matched).length;

  return (
    <div className="space-y-4">
      {/* Report Content — wrapped in ref for PDF capture */}
      <div ref={reportRef} className="bg-white rounded-2xl border border-gray-100">
        {/* Header with Score */}
        <div className="p-6 pb-0">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Score Gauge */}
            <ScoreGauge score={report.trustScore} />

            {/* Verdict & Role */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <h2 className="text-base font-bold text-gray-900">
                  Resume Analysis Report
                </h2>
              </div>
              <p className="text-sm text-gray-500 mb-2">
                For the role of{" "}
                <span className="font-medium text-gray-700">{jd.role}</span>
              </p>
              <span
                className={`inline-block text-xs font-semibold px-3 py-1 rounded-full ${scoreConfig.bg} ${scoreConfig.text}`}
              >
                {report.verdict}
              </span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4">
          <div className="border-b border-gray-100" />
        </div>

        {/* Candidate Info */}
        <div className="px-6 pb-5">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Candidate Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-2.5">
              <User className="w-4 h-4 text-gray-400 shrink-0" />
              <div>
                <p className="text-xs text-gray-400">Name</p>
                <p className="text-sm font-medium text-gray-800">
                  {report.candidateName || "—"}
                </p>
              </div>
            </div>
            {report.candidateEmail && (
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                <div>
                  <p className="text-xs text-gray-400">Email</p>
                  <p className="text-sm font-medium text-gray-800">
                    {report.candidateEmail}
                  </p>
                </div>
              </div>
            )}
            {report.candidatePhone && (
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                <div>
                  <p className="text-xs text-gray-400">Phone</p>
                  <p className="text-sm font-medium text-gray-800">
                    {report.candidatePhone}
                  </p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4 text-gray-400 shrink-0" />
              <div>
                <p className="text-xs text-gray-400">Education</p>
                <p className="text-sm font-medium text-gray-800">
                  {report.education || "—"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Briefcase className="w-4 h-4 text-gray-400 shrink-0" />
              <div>
                <p className="text-xs text-gray-400">Experience</p>
                <p className="text-sm font-medium text-gray-800">
                  {report.experience || "—"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6">
          <div className="border-b border-gray-100" />
        </div>

        {/* Summary */}
        <div className="px-6 py-5">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Summary
          </h3>
          <p className="text-sm text-gray-600 leading-relaxed">
            {report.summary}
          </p>
        </div>

        <div className="px-6">
          <div className="border-b border-gray-100" />
        </div>

        {/* Strengths & Weaknesses */}
        <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Strengths */}
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Strengths
            </h3>
            {report.strengths.length > 0 ? (
              <ul className="space-y-2 border-l-2 border-gray-300 pl-4">
                {report.strengths.map((s, i) => (
                  <li
                    key={i}
                    className="text-sm text-gray-600 leading-relaxed"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-400">No strengths identified.</p>
            )}
          </div>

          {/* Weaknesses */}
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Areas of Concern
            </h3>
            {report.weaknesses.length > 0 ? (
              <ul className="space-y-2 border-l-2 border-gray-200 pl-4">
                {report.weaknesses.map((w, i) => (
                  <li
                    key={i}
                    className="text-sm text-gray-600 leading-relaxed"
                  >
                    {w}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-400">
                No concerns identified.
              </p>
            )}
          </div>
        </div>

        <div className="px-6">
          <div className="border-b border-gray-100" />
        </div>

        {/* Skills Match Table */}
        <div className="px-6 py-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Skills Match
            </h3>
            <span className="text-xs text-gray-400">
              {matchedCount} of {report.skillsMatch.length} matched
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-xs font-semibold text-gray-400 pb-2 pr-4">
                    Skill
                  </th>
                  <th className="text-center text-xs font-semibold text-gray-400 pb-2 px-4 w-16">
                    Match
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-400 pb-2 pl-4">
                    Note
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {report.skillsMatch.map((s, i) => (
                  <tr key={i}>
                    <td className="py-2.5 pr-4">
                      <span className="text-sm font-medium text-gray-700">
                        {s.skill}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      {s.matched ? (
                        <Check className="w-4 h-4 text-gray-500 mx-auto" />
                      ) : (
                        <X className="w-4 h-4 text-gray-300 mx-auto" />
                      )}
                    </td>
                    <td className="py-2.5 pl-4">
                      <span className="text-xs text-gray-500">{s.note}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6">
          <div className="border-b border-gray-100" />
        </div>

        {/* Recommendation */}
        <div className="px-6 py-5">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Recommendation
          </h3>
          <div className="bg-gray-50 rounded-xl px-4 py-3.5">
            <p className="text-sm text-gray-600 leading-relaxed">
              {report.recommendation}
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onReset}
          className="cursor-pointer inline-flex items-center gap-2 border border-gray-200 rounded-xl px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Analyze Another
        </button>

        <button
          type="button"
          onClick={downloadPDF}
          disabled={downloading}
          className="cursor-pointer inline-flex items-center gap-2 border border-gray-200 rounded-xl px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Download className="w-4 h-4" />
          {downloading ? "Generating PDF…" : "Download PDF"}
        </button>
      </div>
    </div>
  );
}
