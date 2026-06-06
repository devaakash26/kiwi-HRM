"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Sparkles, X, Plus, Upload, CheckCircle2, FileText, Loader2 } from "lucide-react";
import BannerCanvas from "./BannerCanvas";

interface JDData {
  role: string;
  skills: string[];
  bio: string;
  description: string;
  jdFileUrl?: string;
  jdFileName?: string;
}

interface Props {
  data: JDData;
  onChange: (data: JDData) => void;
  onNext: () => void;
}

export type { JDData };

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
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all"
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

export default function StepJDSetup({ data, onChange, onNext }: Props) {
  const [mode, setMode] = useState<"manual" | "upload">(data.jdFileUrl ? "upload" : "manual");
  const [suggestedSkills, setSuggestedSkills] = useState<string[]>([]);
  const [loadingSkills, setLoadingSkills] = useState(false);
  const [manualSkill, setManualSkill] = useState("");
  const [uploading, setUploading] = useState(false);
  const [jdDragOver, setJdDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const skillInputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canContinue = data.role.trim().length > 0 && data.skills.length >= 2;

  const fetchSuggestions = useCallback(async (role: string) => {
    if (!role.trim()) { setSuggestedSkills([]); return; }
    setLoadingSkills(true);
    try {
      const res = await fetch("/api/hr/ai-resume/suggest-skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        const result = await res.json();
        const skills: string[] = result.skills ?? [];
        setSuggestedSkills(skills.filter(s => !data.skills.some(sel => sel.toLowerCase() === s.toLowerCase())));
      }
    } catch { /* silent */ } finally { setLoadingSkills(false); }
  }, [data.skills]);

  const handleRoleChange = (value: string) => {
    onChange({ ...data, role: value });
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length >= 3) debounceRef.current = setTimeout(() => fetchSuggestions(value), 600);
    else setSuggestedSkills([]);
  };

  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current); }, []);

  const addSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed || data.skills.some(s => s.toLowerCase() === trimmed.toLowerCase())) return;
    onChange({ ...data, skills: [...data.skills, trimmed] });
    setSuggestedSkills(prev => prev.filter(s => s.toLowerCase() !== trimmed.toLowerCase()));
  };

  const removeSkill = (skill: string) => onChange({ ...data, skills: data.skills.filter(s => s !== skill) });

  const handleManualSkillKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { e.preventDefault(); addSkill(manualSkill); setManualSkill(""); }
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/hr/ai-resume/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        onChange({ ...data, jdFileUrl: result.url, jdFileName: file.name });
      }
    } catch { /* silent */ } finally { setUploading(false); }
  };

  const hintText = (() => {
    if (canContinue) return "All set — ready to continue";
    if (!data.role.trim() && data.skills.length < 2) return "Add a job role and at least 2 skills to continue";
    if (!data.role.trim()) return "Add a job role to continue";
    return `Add ${2 - data.skills.length} more skill${2 - data.skills.length === 1 ? "" : "s"} to continue`;
  })();

  return (
    <div className="rounded-2xl overflow-hidden border border-gray-200/60 shadow-sm">

      {/* ── BANNER ────────────────────────────────────────── */}
      <div className="relative overflow-hidden" style={{ minHeight: "230px" }}>
        <BannerCanvas />
        <div className="relative z-10 flex items-center justify-between gap-10 px-10 py-9 lg:py-10">
          {/* Left */}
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
              {mode === "upload" ? "Upload Job Description" : "Set Up Job Requirements"}
            </h2>

            <p className="text-[13px] leading-relaxed max-w-sm" style={{ color: "rgba(255,255,255,0.35)" }}>
              {mode === "upload"
                ? "Attach your JD file and add the role details below. AI reads both to generate a precise match report."
                : "Define the role and key skills. AI scores each resume and surfaces best-fit candidates with a detailed breakdown."}
            </p>

            {/* Mode buttons */}
            <div className="flex items-center gap-2 mt-1">
              <button
                type="button"
                onClick={() => setMode("manual")}
                className="cursor-pointer text-[13px] font-semibold px-5 py-2 rounded-[7px] transition-all"
                style={
                  mode === "manual"
                    ? { background: "#fff", color: "#07070e" }
                    : { background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.5)", border: "0.5px solid rgba(255,255,255,0.12)" }
                }
              >
                Fill Details
              </button>
              <button
                type="button"
                onClick={() => setMode("upload")}
                className="cursor-pointer inline-flex items-center gap-1.5 text-[13px] font-medium px-4 py-2 rounded-[7px] transition-all"
                style={
                  mode === "upload"
                    ? { background: "#fff", color: "#07070e" }
                    : { background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.5)", border: "0.5px solid rgba(255,255,255,0.12)" }
                }
              >
                <Upload className="w-3.5 h-3.5" />
                Upload JD
              </button>
            </div>
          </div>

          {/* Right: step tracker */}
          <StepTracker current={1} />
        </div>
      </div>

      {/* ── FORM ──────────────────────────────────────────── */}
      <div className="bg-white px-10 py-8">

        {/* JD File Upload zone */}
        {mode === "upload" && (
          <div className="mb-6">
            <label className="block text-[11px] font-medium uppercase tracking-wider mb-1.5" style={{ color: "#9ca3af", letterSpacing: "1.2px" }}>
              JD File <em className="normal-case not-italic text-[10px] tracking-normal" style={{ color: "#c4c9d4" }}>— optional</em>
            </label>
            {data.jdFileUrl && data.jdFileName ? (
              <div className="flex items-center gap-3 border border-gray-200 rounded-xl px-4 py-3 bg-gray-50">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: "#f3f0ff" }}>
                  <FileText className="w-4.5 h-4.5" style={{ color: "#7c5cf6" }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{data.jdFileName}</p>
                  <p className="text-xs text-gray-400">JD document attached</p>
                </div>
                <CheckCircle2 className="w-4.5 h-4.5 text-gray-400 shrink-0" />
                <button
                  type="button"
                  onClick={() => onChange({ ...data, jdFileUrl: undefined, jdFileName: undefined })}
                  className="cursor-pointer text-gray-300 hover:text-gray-500 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                onDrop={(e) => { e.preventDefault(); setJdDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) handleFileUpload(f); }}
                onDragOver={(e) => { e.preventDefault(); setJdDragOver(true); }}
                onDragLeave={() => setJdDragOver(false)}
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer border border-dashed rounded-[10px] px-5 py-7 flex flex-col items-center justify-center gap-2 transition-all"
                style={{
                  borderColor: jdDragOver ? "#a78bfa" : "#e0e3e9",
                  background: jdDragOver ? "#faf8ff" : "#fafafa",
                }}
              >
                {uploading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-5 h-5 text-gray-300 animate-spin" />
                    <span className="text-sm text-gray-400">Uploading…</span>
                  </div>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-[9px] flex items-center justify-center" style={{ background: "#f3f0ff" }}>
                      <FileText className="w-5 h-5" style={{ color: "#7c5cf6" }} />
                    </div>
                    <p className="text-[13px] font-medium text-gray-700">Drop your JD file here</p>
                    <p className="text-xs text-gray-400">PDF, DOCX or TXT — up to 10 MB</p>
                  </>
                )}
              </div>
            )}
            <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.txt" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); }} className="hidden" />
          </div>
        )}

        {/* Two-column form grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-9 gap-y-5">

          {/* Job Role */}
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider" style={{ color: "#9ca3af", letterSpacing: "1.2px" }}>
              Job Role <em className="normal-case not-italic text-[10px] tracking-normal" style={{ color: "#c4c9d4" }}>— required</em>
            </label>
            <input
              type="text"
              value={data.role}
              onChange={(e) => handleRoleChange(e.target.value)}
              placeholder="e.g. Senior Frontend Engineer"
              className="text-[13.5px] text-gray-900 border rounded-lg px-3.5 py-2.5 outline-none transition-all"
              style={{ borderColor: "#e8eaed", fontFamily: "inherit" }}
              onFocus={(e) => { e.target.style.borderColor = "#a78bfa"; e.target.style.boxShadow = "0 0 0 3px rgba(167,139,250,0.1)"; }}
              onBlur={(e) => { e.target.style.borderColor = "#e8eaed"; e.target.style.boxShadow = "none"; }}
            />
          </div>

          {/* Ideal Candidate Bio */}
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider" style={{ color: "#9ca3af", letterSpacing: "1.2px" }}>
              Ideal Candidate Bio <em className="normal-case not-italic text-[10px] tracking-normal" style={{ color: "#c4c9d4" }}>— optional</em>
            </label>
            <input
              type="text"
              value={data.bio}
              onChange={(e) => onChange({ ...data, bio: e.target.value })}
              placeholder="e.g. 5+ years, startup background, strong communicator"
              className="text-[13.5px] text-gray-900 border rounded-lg px-3.5 py-2.5 outline-none transition-all"
              style={{ borderColor: "#e8eaed", fontFamily: "inherit" }}
              onFocus={(e) => { e.target.style.borderColor = "#a78bfa"; e.target.style.boxShadow = "0 0 0 3px rgba(167,139,250,0.1)"; }}
              onBlur={(e) => { e.target.style.borderColor = "#e8eaed"; e.target.style.boxShadow = "none"; }}
            />
          </div>

          {/* Skills */}
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider" style={{ color: "#9ca3af", letterSpacing: "1.2px" }}>
              Required Skills <em className="normal-case not-italic text-[10px] tracking-normal" style={{ color: "#c4c9d4" }}>— min. 2</em>
            </label>

            {/* Skills input wrap */}
            <div
              className="border rounded-lg px-2.5 py-2 flex flex-wrap gap-1.5 items-center min-h-[46px] cursor-text transition-all"
              style={{ borderColor: "#e8eaed", background: "#fff" }}
              onClick={() => skillInputRef.current?.focus()}
              onFocus={() => {}}
            >
              {data.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-[5px] px-2.5 py-1 text-[12px]"
                  style={{ background: "#f3f0ff", border: "1px solid #ddd6fe", color: "#5b21b6" }}
                >
                  {skill}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeSkill(skill); }}
                    className="cursor-pointer flex items-center transition-colors"
                    style={{ color: "#a78bfa" }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "#5b21b6")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "#a78bfa")}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <input
                ref={skillInputRef}
                type="text"
                value={manualSkill}
                onChange={(e) => setManualSkill(e.target.value)}
                onKeyDown={handleManualSkillKeyDown}
                placeholder={data.skills.length === 0 ? "Type a skill and press Enter" : "Add more…"}
                className="border-none bg-transparent outline-none text-[13px] text-gray-900 min-w-28 flex-1 py-0.5 px-1"
                style={{ fontFamily: "inherit" }}
              />
            </div>

            {/* AI suggestions */}
            {loadingSkills && (
              <div className="flex items-center gap-1.5 mt-1">
                <Sparkles className="w-3 h-3 text-gray-300 animate-pulse" />
                <span className="text-[11px] text-gray-400">Generating suggestions…</span>
              </div>
            )}
            {suggestedSkills.length > 0 && !loadingSkills && (
              <div>
                <p className="text-[11px] text-gray-400 mb-1.5 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> AI suggested — click to add
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestedSkills.slice(0, 8).map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => { addSkill(skill); setManualSkill(""); }}
                      className="cursor-pointer text-[12px] rounded-[5px] px-2.5 py-1 transition-all"
                      style={{ border: "1px solid #e8eaed", color: "#6b7280", background: "#fff" }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#a78bfa"; e.currentTarget.style.color = "#5b21b6"; e.currentTarget.style.background = "#faf8ff"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e8eaed"; e.currentTarget.style.color = "#6b7280"; e.currentTarget.style.background = "#fff"; }}
                    >
                      + {skill}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Job Description */}
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider" style={{ color: "#9ca3af", letterSpacing: "1.2px" }}>
              Job Description <em className="normal-case not-italic text-[10px] tracking-normal" style={{ color: "#c4c9d4" }}>— optional</em>
            </label>
            <textarea
              value={data.description}
              onChange={(e) => onChange({ ...data, description: e.target.value })}
              placeholder="Responsibilities, requirements, what success looks like in this role…"
              rows={5}
              className="text-[13.5px] text-gray-900 border rounded-lg px-3.5 py-2.5 outline-none resize-none transition-all"
              style={{ borderColor: "#e8eaed", fontFamily: "inherit", lineHeight: 1.65 }}
              onFocus={(e) => { e.target.style.borderColor = "#a78bfa"; e.target.style.boxShadow = "0 0 0 3px rgba(167,139,250,0.1)"; }}
              onBlur={(e) => { e.target.style.borderColor = "#e8eaed"; e.target.style.boxShadow = "none"; }}
            />
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 mt-4 border-t border-gray-100">
          <p className="text-[12px] text-gray-400 flex items-center gap-1.5">
            {hintText}
          </p>
          <button
            type="button"
            onClick={onNext}
            disabled={!canContinue}
            className="cursor-pointer inline-flex items-center gap-2 text-white text-[13px] font-semibold px-6 py-2.5 rounded-lg transition-all"
            style={{
              background: "#111",
              opacity: canContinue ? 1 : 0.25,
              fontFamily: "inherit",
            }}
          >
            Continue to Upload Resumes
            <Plus className="w-4 h-4 rotate-45" />
          </button>
        </div>
      </div>
    </div>
  );
}
