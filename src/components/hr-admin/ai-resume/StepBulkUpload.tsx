"use client";

import { useCallback, useRef, useState } from "react";
import { Upload, FileText, CheckCircle2, Loader2, Sparkles, X, ChevronLeft, AlertCircle } from "lucide-react";
import BannerCanvas from "./BannerCanvas";

const STEP_DEFS = [
  { name: "Job Requirements", sub: "Role, skills & description" },
  { name: "Upload Resumes", sub: "Multiple candidate PDFs" },
  { name: "Ranked Results", sub: "Top candidates, scored" },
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

export interface BulkResume {
  id: string;
  url: string;
  fileName: string;
  size: number;
  status: "uploading" | "done" | "error";
}

type ResumesUpdater = BulkResume[] | ((prev: BulkResume[]) => BulkResume[]);

interface Props {
  resumes: BulkResume[];
  onChange: (updater: ResumesUpdater) => void;
  onNext: () => void;
  onBack: () => void;
}

let nextLocalId = 0;
function makeLocalId(): string {
  nextLocalId += 1;
  return `local-${Date.now()}-${nextLocalId}`;
}

const MAX_FILES = 200;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function StepBulkUpload({ resumes, onChange, onNext, onBack }: Props) {
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateById = useCallback((id: string, patch: Partial<BulkResume>) => {
    onChange((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }, [onChange]);

  const uploadOne = useCallback(async (file: File, id: string) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/hr/ai-resume/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        updateById(id, { url: result.url, status: "done" });
      } else {
        updateById(id, { status: "error" });
      }
    } catch {
      updateById(id, { status: "error" });
    }
  }, [updateById]);

  const handleFiles = useCallback((files: FileList | File[]) => {
    setError(null);
    const incoming = Array.from(files);
    const pdfs = incoming.filter((f) => f.type === "application/pdf" && f.size <= 10 * 1024 * 1024);
    if (pdfs.length < incoming.length) setError("Some files were skipped — only PDFs up to 10 MB are accepted.");

    if (resumes.length + pdfs.length > MAX_FILES) {
      setError(`You can upload at most ${MAX_FILES} resumes per batch.`);
      return;
    }

    const additions: BulkResume[] = pdfs.map((f) => ({ id: makeLocalId(), url: "", fileName: f.name, size: f.size, status: "uploading" }));
    onChange((prev) => [...prev, ...additions]);

    pdfs.forEach((file, i) => uploadOne(file, additions[i].id));
  }, [resumes.length, onChange, uploadOne]);

  const removeAt = (id: string) => onChange((prev) => prev.filter((r) => r.id !== id));

  const doneCount = resumes.filter((r) => r.status === "done").length;
  const uploadingCount = resumes.filter((r) => r.status === "uploading").length;
  const canProceed = resumes.length > 0 && uploadingCount === 0 && doneCount > 0;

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
                Bulk Resume Analysis
              </span>
            </div>
            <h2 className="text-[27px] font-bold text-white leading-tight tracking-tight">
              Upload Multiple Resumes
            </h2>
            <p className="text-[13px] leading-relaxed max-w-sm" style={{ color: "rgba(255,255,255,0.35)" }}>
              Upload up to {MAX_FILES} candidate resumes at once. AI analyzes every one against your job requirements and ranks them by fit.
            </p>
          </div>
          <StepTracker current={2} />
        </div>
      </div>

      {/* ── FORM ──────────────────────────────────────────── */}
      <div className="bg-white px-10 py-8">

        <div
          onDrop={(e) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files); }}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
          onClick={() => fileInputRef.current?.click()}
          className="cursor-pointer border rounded-[10px] flex flex-col items-center justify-center gap-2 transition-all"
          style={{
            padding: "40px 20px",
            borderWidth: "1.5px",
            borderStyle: "dashed",
            borderColor: dragOver ? "#a78bfa" : "#e0e3e9",
            background: dragOver ? "#faf8ff" : "#fafafa",
          }}
        >
          <div className="w-10 h-10 rounded-[9px] flex items-center justify-center" style={{ background: "#f3f0ff" }}>
            <Upload className="w-5 h-5" style={{ color: "#7c5cf6" }} />
          </div>
          <p className="text-[13px] font-medium text-gray-700">
            {dragOver ? "Drop the files here" : "Drag and drop resumes here"}
          </p>
          <p className="text-[12px] text-gray-400">or click to browse · PDF only · Max 10 MB each · Up to {MAX_FILES} files</p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          multiple
          onChange={(e) => { if (e.target.files?.length) handleFiles(e.target.files); e.target.value = ""; }}
          className="hidden"
        />

        {error && (
          <p className="mt-2 text-[12px] text-gray-500 bg-gray-50 rounded-lg px-4 py-2.5 flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {error}
          </p>
        )}

        {resumes.length > 0 && (
          <div className="mt-5 space-y-2 max-h-80 overflow-y-auto pr-1">
            {resumes.map((r) => (
              <div
                key={r.id}
                className="flex items-center gap-3 rounded-[10px] px-4 py-3 border"
                style={{ background: "#fafafa", borderColor: "#e8eaed" }}
              >
                <div className="w-9 h-9 rounded-[8px] flex items-center justify-center shrink-0 border bg-white" style={{ borderColor: "#e8eaed" }}>
                  <FileText className="w-4 h-4 text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-gray-800 truncate">{r.fileName}</p>
                  <p className="text-[12px] text-gray-400 mt-0.5">{formatFileSize(r.size)} · PDF</p>
                </div>
                {r.status === "uploading" && <Loader2 className="w-4 h-4 text-gray-300 shrink-0 animate-spin" />}
                {r.status === "done" && <CheckCircle2 className="w-4 h-4 text-gray-400 shrink-0" />}
                {r.status === "error" && <span className="text-[11px] text-rose-500 shrink-0">Upload failed</span>}
                <button type="button" onClick={() => removeAt(r.id)} className="cursor-pointer text-gray-300 hover:text-gray-500 transition-colors shrink-0">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {resumes.length > 0 && (
          <p className="mt-3 text-[12px] text-gray-400">
            {doneCount} of {resumes.length} uploaded{uploadingCount > 0 ? ` · ${uploadingCount} in progress…` : ""}
          </p>
        )}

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
            disabled={!canProceed}
            className="cursor-pointer inline-flex items-center gap-2 text-white text-[13px] font-semibold px-6 py-2.5 rounded-lg transition-all"
            style={{ background: "#111", opacity: canProceed ? 1 : 0.25 }}
          >
            <Sparkles className="w-4 h-4" />
            Analyze {doneCount > 0 ? `${doneCount} Resumes` : "All"}
          </button>
        </div>
      </div>
    </div>
  );
}
