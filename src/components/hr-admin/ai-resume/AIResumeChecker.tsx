"use client";

import { useCallback, useRef, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import StepJDSetup from "./StepJDSetup";
import StepResumeUpload from "./StepResumeUpload";
import StepAnalyzing from "./StepAnalyzing";
import StepReport from "./StepReport";
import type { JDData } from "./StepJDSetup";
import type { AnalysisReport } from "./StepReport";

const STEP_LABELS = ["Job Description", "Upload Resume", "Analysis", "Report"];
const VISIBLE_STEPS = 3; // steps 1, 2, 3 (step 4 is result of step 3)

function StepIndicator({ step }: { step: 1 | 2 | 3 | 4 }) {
  // Map step 4 back to indicator 3 since analysis+report are one logical step
  const displayStep = Math.min(step, 3);
  const label = step === 4 ? STEP_LABELS[3] : STEP_LABELS[step - 1];

  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="flex items-center gap-0">
        {Array.from({ length: VISIBLE_STEPS }, (_, i) => {
          const stepNum = i + 1;
          const isActive = stepNum <= displayStep;
          const isLast = i === VISIBLE_STEPS - 1;

          return (
            <div key={i} className="flex items-center">
              <span
                className={`w-2.5 h-2.5 rounded-full transition-colors ${
                  isActive
                    ? "bg-gray-900"
                    : "bg-white border-2 border-gray-300"
                }`}
              />
              {!isLast && (
                <span
                  className={`w-8 h-0.5 transition-colors ${
                    stepNum < displayStep ? "bg-gray-900" : "bg-gray-200"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
      <span className="text-xs font-medium text-gray-500">{label}</span>
    </div>
  );
}

export default function AIResumeChecker() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [jdData, setJdData] = useState<JDData>({
    role: "",
    skills: [],
    bio: "",
    description: "",
  });
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [resumeFileName, setResumeFileName] = useState<string | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Track whether the API call has resolved and the timer has completed
  const apiDoneRef = useRef(false);
  const timerDoneRef = useRef(false);
  const apiResultRef = useRef<AnalysisReport | null>(null);
  const apiErrorRef = useRef<string | null>(null);

  const tryMoveToReport = useCallback(() => {
    if (apiDoneRef.current && timerDoneRef.current) {
      if (apiErrorRef.current) {
        setError(apiErrorRef.current);
        setStep(2); // Go back to upload step on error
      } else if (apiResultRef.current) {
        setReport(apiResultRef.current);
        setStep(4);
      }
    }
  }, []);

  const startAnalysis = useCallback(() => {
    // Reset tracking
    apiDoneRef.current = false;
    timerDoneRef.current = false;
    apiResultRef.current = null;
    apiErrorRef.current = null;
    setError(null);
    setStep(3);

    // Fire the API call
    fetch("/api/hr/ai-resume/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: jdData.role,
        skills: jdData.skills,
        bio: jdData.bio,
        description: jdData.description,
        jdFileUrl: jdData.jdFileUrl,
        resumeUrl,
      }),
    })
      .then(async (res) => {
        if (res.ok) {
          apiResultRef.current = await res.json();
        } else {
          apiErrorRef.current =
            "Analysis failed. The server returned an error. Please try again.";
        }
      })
      .catch(() => {
        apiErrorRef.current =
          "Network error. Please check your connection and try again.";
      })
      .finally(() => {
        apiDoneRef.current = true;
        tryMoveToReport();
      });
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

  return (
    <div className="flex-1 overflow-auto bg-gray-50">
      <div className="max-w-3xl mx-auto p-6 lg:p-8">
        {/* Step Indicator */}
        <StepIndicator step={step} />

        {/* Error Banner */}
        {error && (
          <div className="mb-4 flex items-start gap-3 bg-white rounded-2xl border border-gray-100 px-5 py-4">
            <AlertCircle className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-600">{error}</p>
            </div>
            <button
              type="button"
              onClick={startAnalysis}
              className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-800 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Step Content */}
        {step === 1 && (
          <StepJDSetup
            data={jdData}
            onChange={setJdData}
            onNext={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <StepResumeUpload
            resumeUrl={resumeUrl}
            resumeFileName={resumeFileName}
            onUploaded={(url, fileName) => {
              setResumeUrl(url);
              setResumeFileName(fileName);
            }}
            onNext={startAnalysis}
            onBack={() => setStep(1)}
          />
        )}

        {step === 3 && <StepAnalyzing onComplete={handleTimerComplete} />}

        {step === 4 && report && (
          <StepReport
            report={report}
            jd={{ role: jdData.role, skills: jdData.skills }}
            onReset={handleReset}
          />
        )}
      </div>
    </div>
  );
}
