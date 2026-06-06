"use client";

import { useCallback, useRef, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import StepJDSetup from "./StepJDSetup";
import StepResumeUpload from "./StepResumeUpload";
import StepAnalyzing from "./StepAnalyzing";
import StepReport from "./StepReport";
import type { JDData } from "./StepJDSetup";
import type { AnalysisReport } from "./StepReport";

export default function AIResumeChecker() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [jdData, setJdData] = useState<JDData>({ role: "", skills: [], bio: "", description: "" });
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [resumeFileName, setResumeFileName] = useState<string | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const handleReset = () => {
    setStep(1);
    setJdData({ role: "", skills: [], bio: "", description: "" });
    setResumeUrl(null);
    setResumeFileName(null);
    setReport(null);
    setError(null);
    apiDoneRef.current = false;
    timerDoneRef.current = false;
    apiResultRef.current = null;
    apiErrorRef.current = null;
  };

  const isFullscreen = step === 3;

  return (
    <div className={`min-h-full bg-gray-50 ${isFullscreen ? "" : "p-4 lg:p-6"}`}>
      {error && !isFullscreen && (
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

      {step === 1 && <StepJDSetup data={jdData} onChange={setJdData} onNext={() => setStep(2)} />}
      {step === 2 && (
        <StepResumeUpload
          resumeUrl={resumeUrl}
          resumeFileName={resumeFileName}
          onUploaded={(url, fn) => { setResumeUrl(url); setResumeFileName(fn); }}
          onNext={startAnalysis}
          onBack={() => setStep(1)}
        />
      )}
      {step === 3 && <StepAnalyzing onComplete={handleTimerComplete} />}
      {step === 4 && report && (
        <StepReport report={report} jd={{ role: jdData.role, skills: jdData.skills }} onReset={handleReset} />
      )}
    </div>
  );
}
