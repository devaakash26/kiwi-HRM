"use client";

import { useCallback, useRef, useState } from "react";
import { AlertCircle, RefreshCw, User, Users } from "lucide-react";
import StepJDSetup from "./StepJDSetup";
import StepResumeUpload from "./StepResumeUpload";
import StepAnalyzing from "./StepAnalyzing";
import StepReport from "./StepReport";
import StepBulkUpload from "./StepBulkUpload";
import NotificationModal from "./NotificationModal";
import type { JDData } from "./StepJDSetup";
import type { AnalysisReport } from "./StepReport";
import type { BulkResume } from "./StepBulkUpload";

type Mode = "single" | "bulk";

function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <div className="mb-5 inline-flex items-center gap-1 bg-white rounded-xl border border-gray-200/60 p-1 shadow-sm">
      {([
        { key: "single" as const, label: "Single Candidate", icon: User },
        { key: "bulk" as const, label: "Bulk Analysis", icon: Users },
      ]).map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className="cursor-pointer inline-flex items-center gap-2 text-[13px] font-medium px-4 py-2 rounded-lg transition-all"
          style={mode === key ? { background: "#111", color: "#fff" } : { color: "#6b7280" }}
        >
          <Icon className="w-3.5 h-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
}

export default function AIResumeChecker() {
  const [mode, setMode] = useState<Mode>("single");
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [jdData, setJdData] = useState<JDData>({ role: "", skills: [], bio: "", description: "" });

  // Single-candidate flow state
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [resumeFileName, setResumeFileName] = useState<string | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Bulk flow state
  const [bulkResumes, setBulkResumes] = useState<BulkResume[]>([]);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [bulkStarting, setBulkStarting] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [batchTitle, setBatchTitle] = useState("");
  const [batchResumeCount, setBatchResumeCount] = useState(0);

  const apiDoneRef = useRef(false);
  const timerDoneRef = useRef(false);
  const apiResultRef = useRef<AnalysisReport | null>(null);
  const apiErrorRef = useRef<string | null>(null);

  const tryMoveToReport = useCallback(() => {
    if (apiDoneRef.current && timerDoneRef.current) {
      if (apiErrorRef.current) {
        setError(apiErrorRef.current);
        setStep(2);
      } else if (apiResultRef.current) {
        setReport(apiResultRef.current);
        setStep(4);
      }
    }
  }, []);

  const startAnalysis = useCallback(() => {
    apiDoneRef.current = false;
    timerDoneRef.current = false;
    apiResultRef.current = null;
    apiErrorRef.current = null;
    setError(null);
    setStep(3);

    fetch("/api/hr/ai-resume/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resumeUrl,
        jdFileUrl: jdData.jdFileUrl ?? null,
        jd: { role: jdData.role, skills: jdData.skills, bio: jdData.bio, description: jdData.description },
      }),
    })
      .then(async (res) => {
        if (res.ok) apiResultRef.current = await res.json();
        else apiErrorRef.current = "Analysis failed. Please try again.";
      })
      .catch(() => { apiErrorRef.current = "Network error. Please check your connection."; })
      .finally(() => { apiDoneRef.current = true; tryMoveToReport(); });
  }, [jdData, resumeUrl, tryMoveToReport]);

  const handleTimerComplete = useCallback(() => {
    timerDoneRef.current = true;
    tryMoveToReport();
  }, [tryMoveToReport]);

  const startBulkAnalysis = useCallback(async () => {
    setBulkError(null);
    setBulkStarting(true);
    const doneResumes = bulkResumes.filter((r) => r.status === "done");
    const title = `${jdData.role || "Bulk Analysis"} — ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
    try {
      const res = await fetch("/api/hr/ai-resume/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumes: doneResumes.map((r) => ({ url: r.url, fileName: r.fileName })),
          jdFileUrl: jdData.jdFileUrl ?? null,
          jd: { role: jdData.role, skills: jdData.skills, bio: jdData.bio, description: jdData.description },
          title,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setBatchId(json.batchId);
        setBatchTitle(title);
        setBatchResumeCount(doneResumes.length);
        setShowNotificationModal(true);
      } else {
        const json = await res.json().catch(() => null);
        setBulkError(json?.error ?? "Failed to start batch analysis. Please try again.");
      }
    } catch {
      setBulkError("Network error. Please check your connection.");
    } finally {
      setBulkStarting(false);
    }
  }, [bulkResumes, jdData]);

  const handleReset = () => {
    setStep(1);
    setJdData({ role: "", skills: [], bio: "", description: "" });
    setResumeUrl(null);
    setResumeFileName(null);
    setReport(null);
    setError(null);
    setBulkResumes([]);
    setBatchId(null);
    setBulkError(null);
    apiDoneRef.current = false;
    timerDoneRef.current = false;
    apiResultRef.current = null;
    apiErrorRef.current = null;
  };

  const handleModeChange = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setStep(1);
    setResumeUrl(null);
    setResumeFileName(null);
    setReport(null);
    setError(null);
    setBulkResumes([]);
    setBatchId(null);
    setBulkError(null);
  };

  const isFullscreen = mode === "single" && step === 3;

  return (
    <div className={`min-h-full bg-gray-50 ${isFullscreen ? "" : "p-4 lg:p-6"}`}>
      {!isFullscreen && step < 3 && <ModeToggle mode={mode} onChange={handleModeChange} />}

      {error && !isFullscreen && mode === "single" && (
        <div className="mb-5 flex items-center gap-3 bg-white rounded-2xl border border-gray-100 px-5 py-3.5 shadow-sm">
          <AlertCircle className="w-4 h-4 text-gray-400 shrink-0" />
          <p className="flex-1 text-sm text-gray-600">{error}</p>
          <button
            type="button"
            onClick={startAnalysis}
            className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-800 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {bulkError && mode === "bulk" && (
        <div className="mb-5 flex items-center gap-3 bg-white rounded-2xl border border-gray-100 px-5 py-3.5 shadow-sm">
          <AlertCircle className="w-4 h-4 text-gray-400 shrink-0" />
          <p className="flex-1 text-sm text-gray-600">{bulkError}</p>
        </div>
      )}

      {step === 1 && <StepJDSetup data={jdData} onChange={setJdData} onNext={() => setStep(2)} />}

      {mode === "single" && step === 2 && (
        <StepResumeUpload
          resumeUrl={resumeUrl}
          resumeFileName={resumeFileName}
          onUploaded={(url, fn) => { setResumeUrl(url); setResumeFileName(fn); }}
          onNext={startAnalysis}
          onBack={() => setStep(1)}
        />
      )}
      {mode === "single" && step === 3 && <StepAnalyzing onComplete={handleTimerComplete} />}
      {mode === "single" && step === 4 && report && (
        <StepReport report={report} jd={{ role: jdData.role, skills: jdData.skills }} onReset={handleReset} />
      )}

      {mode === "bulk" && step === 2 && (
        <StepBulkUpload
          resumes={bulkResumes}
          onChange={setBulkResumes}
          onNext={startBulkAnalysis}
          onBack={() => setStep(1)}
        />
      )}
      {mode === "bulk" && bulkStarting && (
        <div className="flex items-center justify-center py-24">
          <p className="text-[13px] text-gray-400">Starting batch analysis…</p>
        </div>
      )}
      {showNotificationModal && batchId && (
        <NotificationModal
          batchId={batchId}
          resumeCount={batchResumeCount}
          title={batchTitle}
          onDone={() => {
            setShowNotificationModal(false);
            window.location.href = "/dashboard/ai-resume/history";
          }}
        />
      )}
    </div>
  );
}
