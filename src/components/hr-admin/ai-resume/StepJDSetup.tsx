"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Sparkles, X, Plus, Upload, CheckCircle2, FileText,
  ChevronRight, Loader2,
} from "lucide-react";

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

export default function StepJDSetup({ data, onChange, onNext }: Props) {
  const [mode, setMode] = useState<"manual" | "upload">(data.jdFileUrl ? "upload" : "manual");
  const [suggestedSkills, setSuggestedSkills] = useState<string[]>([]);
  const [loadingSkills, setLoadingSkills] = useState(false);
  const [manualSkill, setManualSkill] = useState("");
  const [uploading, setUploading] = useState(false);
  const [jdDragOver, setJdDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-gray-200/70 shadow-sm">

      {/* ─── HERO ─────────────────────────────────────────── */}
      <div
        className="relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #0c0c1d 0%, #1a1a2e 50%, #1e1b4b 100%)" }}
      >
        {/* decorative glows */}
        <div
          className="absolute pointer-events-none"
          style={{
            top: "-80px", right: "-80px", width: "300px", height: "300px",
            background: "radial-gradient(circle, rgba(139,92,246,0.2) 0%, transparent 65%)",
          }}
        />
        <div
          className="absolute pointer-events-none"
          style={{
            bottom: "-40px", left: "20%", width: "220px", height: "220px",
            background: "radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 65%)",
          }}
        />
        {/* dot grid */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.045) 1px, transparent 1px)",
            backgroundSize: "30px 30px",
          }}
        />

        <div className="relative px-8 pt-9 pb-8">
          {/* top badges */}
          <div className="flex flex-wrap items-center gap-2 mb-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/8 border border-white/10">
              <Sparkles className="w-3 h-3 text-violet-300" />
              <span className="text-[11px] text-violet-300 font-semibold tracking-widest uppercase">AI Resume Checker</span>
            </span>
            <span className="text-[11px] text-white/30 font-medium px-2.5 py-1 rounded-full border border-white/8">
              Step 1 of 3
            </span>
          </div>

          {mode === "manual" ? (
            <>
              <h2 className="text-[22px] font-bold text-white mb-2 leading-snug">
                Set Up Job Requirements
              </h2>
              <p className="text-sm text-white/45 max-w-xl leading-relaxed">
                Define the role and key skills. Our AI uses these inputs to score resumes and surface the best-fit candidates with a detailed report.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-[22px] font-bold text-white mb-2 leading-snug">
                Upload Job Description
              </h2>
              <p className="text-sm text-white/45 max-w-xl leading-relaxed">
                Attach your JD document and add the role details below. The AI reads both to generate a precise candidate compatibility report.
              </p>
            </>
          )}

          {/* mode tabs */}
          <div className="flex items-center gap-1.5 mt-6">
            {(["manual", "upload"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`cursor-pointer px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  mode === m
                    ? "bg-white text-gray-900 shadow-sm"
                    : "bg-white/8 text-white/45 hover:bg-white/14 hover:text-white/70 border border-white/10"
                }`}
              >
                {m === "manual" ? "Fill Details" : "Upload JD"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ─── BODY ─────────────────────────────────────────── */}
      <div className="bg-white">

        {/* JD file upload zone (upload mode only) */}
        {mode === "upload" && (
          <div className="px-6 lg:px-8 pt-6 pb-0">
            {data.jdFileUrl && data.jdFileName ? (
              <div className="flex items-center gap-4 bg-gray-50 rounded-2xl px-5 py-4 border border-gray-100">
                <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center shrink-0 shadow-sm">
                  <FileText className="w-5 h-5 text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{data.jdFileName}</p>
                  <p className="text-xs text-gray-400 mt-0.5">JD document attached</p>
                </div>
                <CheckCircle2 className="w-5 h-5 text-gray-400 shrink-0" />
                <button
                  type="button"
                  onClick={() => onChange({ ...data, jdFileUrl: undefined, jdFileName: undefined })}
                  className="cursor-pointer text-gray-300 hover:text-gray-500 transition-colors ml-1"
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
                className={`cursor-pointer border-2 border-dashed rounded-2xl px-6 py-10 text-center transition-all ${
                  jdDragOver ? "border-gray-400 bg-gray-50" : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
                }`}
              >
                {uploading ? (
                  <div className="flex flex-col items-center gap-2.5">
                    <Loader2 className="w-7 h-7 text-gray-300 animate-spin" />
                    <p className="text-sm text-gray-400">Uploading document…</p>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-3">
                      <Upload className="w-5 h-5 text-gray-400" />
                    </div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Drop your JD file here</p>
                    <p className="text-xs text-gray-400">or click to browse · PDF, DOC, DOCX · Max 10 MB</p>
                  </>
                )}
              </div>
            )}
            <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx" onChange={handleFileSelect} className="hidden" />
          </div>
        )}

        {/* Two-column form */}
        <div className="px-6 lg:px-8 py-6 lg:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-7">

            {/* ── Left: Role + Skills */}
            <div className="space-y-6">
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Job Role <span className="text-gray-300 normal-case tracking-normal font-normal">— required</span>
                </label>
                <input
                  type="text"
                  value={data.role}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  placeholder="e.g. Senior Frontend Engineer"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900/8 focus:border-gray-400 transition-colors"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Required Skills <span className="text-gray-300 normal-case tracking-normal font-normal">— min. 2</span>
                </label>

                {/* Selected chips */}
                {data.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {data.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 bg-gray-900 text-white rounded-full px-3 py-1 text-xs font-medium"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => removeSkill(skill)}
                          className="cursor-pointer opacity-50 hover:opacity-90 transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* AI suggestion state */}
                {loadingSkills && (
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <Sparkles className="w-3 h-3 text-gray-300 animate-pulse" />
                    <span className="text-xs text-gray-400">Generating suggestions…</span>
                  </div>
                )}

                {suggestedSkills.length > 0 && !loadingSkills && (
                  <div className="mb-3">
                    <p className="text-[11px] text-gray-400 mb-2 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      AI suggested — click to add
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {suggestedSkills.map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => addSkill(skill)}
                          className="cursor-pointer border border-gray-200 text-gray-600 rounded-full px-3 py-1 text-xs font-medium hover:border-gray-800 hover:text-gray-900 hover:bg-gray-50 transition-all"
                        >
                          + {skill}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Manual entry */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={manualSkill}
                    onChange={(e) => setManualSkill(e.target.value)}
                    onKeyDown={handleManualSkillKeyDown}
                    placeholder="Type a skill and press Enter"
                    className="flex-1 border border-gray-200 rounded-xl px-4 py-2 text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900/8 focus:border-gray-400 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => { addSkill(manualSkill); setManualSkill(""); }}
                    disabled={!manualSkill.trim()}
                    className="cursor-pointer w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:border-gray-400 disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {data.skills.length > 0 && data.skills.length < 2 && (
                  <p className="text-[11px] text-gray-400 mt-1.5">
                    Add {2 - data.skills.length} more skill to continue
                  </p>
                )}
              </div>
            </div>

            {/* ── Right: Bio + Description */}
            <div className="space-y-6">
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Ideal Candidate Bio <span className="text-gray-300 normal-case tracking-normal font-normal">— optional</span>
                </label>
                <textarea
                  value={data.bio}
                  onChange={(e) => onChange({ ...data, bio: e.target.value })}
                  placeholder="Describe the ideal candidate's profile, background, and mindset…"
                  rows={4}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 placeholder-gray-300 resize-none focus:outline-none focus:ring-2 focus:ring-gray-900/8 focus:border-gray-400 transition-colors"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Job Description <span className="text-gray-300 normal-case tracking-normal font-normal">— optional</span>
                </label>
                <textarea
                  value={data.description}
                  onChange={(e) => onChange({ ...data, description: e.target.value })}
                  placeholder="Responsibilities, requirements, what success looks like in this role…"
                  rows={6}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 placeholder-gray-300 resize-none focus:outline-none focus:ring-2 focus:ring-gray-900/8 focus:border-gray-400 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-between pt-6 mt-6 border-t border-gray-100">
            <p className="text-xs text-gray-400">
              {data.skills.length === 0
                ? "Add at least 2 skills to continue"
                : data.skills.length < 2
                ? `${2 - data.skills.length} more skill needed`
                : `${data.skills.length} skill${data.skills.length !== 1 ? "s" : ""} added`}
            </p>
            <button
              type="button"
              onClick={onNext}
              disabled={!canContinue}
              className="cursor-pointer inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors"
            >
              Continue
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
