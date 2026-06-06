"use client";

import { useCallback, useRef, useState } from "react";
import { Upload, FileText, CheckCircle2, Loader2, Sparkles, X, ChevronLeft } from "lucide-react";
import BannerCanvas from "./BannerCanvas";

const STEP_DEFS = [
  { name: "Job Requirements", sub: "Role, skills & description" },
  { name: "Upload Resume", sub: "Candidate PDF document" },
  { name: "View Report", sub: "AI-scored analysis" },
];

function StepTracker({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <div className="hidden lg:flex flex-col gap-0.5 shrink-0">
      {STEP_DEFS.map((s, i) => {
        const num = i + 1;
        const isDone = num < Math.min(current, 3);
        const isActive = num === Math.min(current, 3);
        return (
          <div key={i}>
            <div
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl"
              style={isActive ? { background: "rgba(255,255,255,0.07)", border: "0.5px solid rgba(255,255,255,0.1)" } : {}}
            >
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                style={
                  isActive
                    ? { background: "#fff", color: "#07070e" }
                    : isDone
                    ? { background: "rgba(255,255,255,0.12)", border: "0.5px solid rgba(255,255,255,0.2)", color: "rgba(255,255,255,.5)" }
                    : { background: "rgba(255,255,255,0.08)", border: "0.5px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.3)" }
                }
              >
                {num}
              </div>
              <div style={!isActive ? { opacity: 0.4 } : {}}>
                <p className="text-[13px] font-medium text-white/80 leading-none">{s.name}</p>
                <p className="text-[11px] mt-0.5" style={{ color: "rgba(255,255,255,0.28)" }}>{s.sub}</p>
              </div>
            </div>
            {i < STEP_DEFS.length - 1 && (
              <div className="w-px h-3.5 ml-7" style={{ background: "rgba(255,255,255,0.08)" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

interface Props {
  resumeUrl: string | null;
  resumeFileName: string | null;
  onUploaded: (url: string, fileName: string) => void;
  onNext: () => void;
  onBack: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function StepResumeUpload({ resumeUrl, resumeFileName, onUploaded, onNext, onBack }: Props) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    if (file.type !== "application/pdf") { setError("Only PDF files are accepted."); return; }
    if (file.size > 10 * 1024 * 1024) { setError("File size must be less than 10 MB."); return; }

    setUploading(true);
    setUploadProgress(0);
    setFileSize(file.size);

    const iv = setInterval(() => {
      setUploadProgress((p) => { if (p >= 88) { clearInterval(iv); return 88; } return p + Math.random() * 12; });
    }, 180);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/hr/ai-resume/upload", { method: "POST", body: formData });
      clearInterval(iv);
      if (res.ok) {
        const result = await res.json();
        setUploadProgress(100);
        setTimeout(() => onUploaded(result.url, file.name), 300);
      } else {
        setError("Upload failed. Please try again.");
        setUploadProgress(0);
      }
    } catch {
      clearInterval(iv);
      setError("Network error. Please check your connection.");
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  }, [onUploaded]);

  const isUploaded = !!resumeUrl && !!resumeFileName;

  return (
    <div className="rounded-2xl overflow-hidden border border-gray-200/60 shadow-sm">

      {/* ── BANNER ────────────────────────────────────────── */}
      <div className="relative overflow-hidden" style={{ minHeight: "220px" }}>
        <BannerCanvas />
        <div className="relative z-10 flex items-center justify-between gap-10 px-10 py-9 lg:py-10">
          <div className="flex flex-col gap-3 min-w-0">
            <div
              className="inline-flex items-center gap-2 w-fit px-3 py-1.5 rounded-md"
              style={{ background: "rgba(255,255,255,0.06)", border: "0.5px solid rgba(255,255,255,0.12)" }}
            >
              <Sparkles className="w-3 h-3" style={{ color: "rgba(255,255,255,0.4)" }} />
              <span className="text-[11px] font-medium tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.45)" }}>
                AI Resume Checker
              </span>
            </div>
            <h2 className="text-[27px] font-bold text-white leading-tight tracking-tight">
              Upload Candidate Resume
            </h2>
            <p className="text-[13px] leading-relaxed max-w-sm" style={{ color: "rgba(255,255,255,0.35)" }}>
              Upload the candidate&apos;s resume as a PDF. AI parses it, extracts skills, and compares it against your job requirements.
            </p>
          </div>
          <StepTracker current={2} />
        </div>
      </div>

      {/* ── FORM ──────────────────────────────────────────── */}
      <div className="bg-white px-10 py-8">

        {isUploaded ? (
          <div
            className="flex items-center gap-4 rounded-[10px] px-5 py-4 border"
            style={{ background: "#fafafa", borderColor: "#e8eaed" }}
          >
            <div className="w-11 h-11 rounded-[9px] flex items-center justify-center shrink-0 border bg-white" style={{ borderColor: "#e8eaed" }}>
              <FileText className="w-5 h-5 text-gray-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-gray-800 truncate">{resumeFileName}</p>
              {fileSize && <p className="text-[12px] text-gray-400 mt-0.5">{formatFileSize(fileSize)} · PDF</p>}
            </div>
            <CheckCircle2 className="w-5 h-5 text-gray-400 shrink-0" />
            <button
              type="button"
              onClick={() => { onUploaded("", ""); }}
              className="cursor-pointer text-gray-300 hover:text-gray-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div
            onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) handleFile(f); }}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
            onClick={() => !uploading && fileInputRef.current?.click()}
            className="cursor-pointer border rounded-[10px] flex flex-col items-center justify-center gap-2 transition-all"
            style={{
              padding: "52px 20px",
              borderWidth: "1.5px",
              borderStyle: "dashed",
              borderColor: dragOver ? "#a78bfa" : "#e0e3e9",
              background: dragOver ? "#faf8ff" : "#fafafa",
            }}
          >
            {uploading ? (
              <div className="text-center space-y-4">
                <Loader2 className="w-9 h-9 text-gray-300 mx-auto animate-spin" />
                <div>
                  <p className="text-[13px] text-gray-500 mb-3">Uploading resume…</p>
                  <div className="w-48 mx-auto h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gray-800 rounded-full transition-all duration-300" style={{ width: `${Math.min(uploadProgress, 100)}%` }} />
                  </div>
                  <p className="text-[12px] text-gray-400 mt-2 tabular-nums">{Math.round(uploadProgress)}%</p>
                </div>
              </div>
            ) : (
              <>
                <div className="w-10 h-10 rounded-[9px] flex items-center justify-center" style={{ background: "#f3f0ff" }}>
                  <Upload className="w-5 h-5" style={{ color: "#7c5cf6" }} />
                </div>
                <p className="text-[13px] font-medium text-gray-700">
                  {dragOver ? "Drop the file here" : "Drag and drop resume here"}
                </p>
                <p className="text-[12px] text-gray-400">or click to browse · PDF only · Max 10 MB</p>
              </>
            )}
          </div>
        )}

        {error && (
          <p className="mt-2 text-[12px] text-gray-500 bg-gray-50 rounded-lg px-4 py-2.5">{error}</p>
        )}

        <input ref={fileInputRef} type="file" accept=".pdf" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} className="hidden" />

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 mt-6 border-t border-gray-100">
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-500 hover:text-gray-800 px-4 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!isUploaded}
            className="cursor-pointer inline-flex items-center gap-2 text-white text-[13px] font-semibold px-6 py-2.5 rounded-lg transition-all"
            style={{ background: "#111", opacity: isUploaded ? 1 : 0.25 }}
          >
            <Sparkles className="w-4 h-4" />
            Analyze Resume
          </button>
        </div>
      </div>
    </div>
  );
}
