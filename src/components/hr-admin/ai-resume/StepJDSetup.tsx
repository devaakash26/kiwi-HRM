"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Sparkles,
  X,
  Plus,
  Upload,
  CheckCircle2,
  FileText,
  ChevronRight,
  Loader2,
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
  const [suggestedSkills, setSuggestedSkills] = useState<string[]>([]);
  const [loadingSkills, setLoadingSkills] = useState(false);
  const [manualSkill, setManualSkill] = useState("");
  const [showFileUpload, setShowFileUpload] = useState(!!data.jdFileUrl);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canContinue = data.role.trim().length > 0 && data.skills.length >= 2;

  // Debounced skill suggestion fetch
  const fetchSuggestions = useCallback(
    async (role: string) => {
      if (!role.trim()) {
        setSuggestedSkills([]);
        return;
      }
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
          // Filter out already selected skills
          setSuggestedSkills(
            skills.filter(
              (s) =>
                !data.skills.some(
                  (sel) => sel.toLowerCase() === s.toLowerCase()
                )
            )
          );
        }
      } catch {
        // Silently fail — suggestions are non-critical
      } finally {
        setLoadingSkills(false);
      }
    },
    [data.skills]
  );

  const handleRoleChange = (value: string) => {
    onChange({ ...data, role: value });
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(value), 600);
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const addSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (
      !trimmed ||
      data.skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())
    )
      return;
    onChange({ ...data, skills: [...data.skills, trimmed] });
    setSuggestedSkills((prev) =>
      prev.filter((s) => s.toLowerCase() !== trimmed.toLowerCase())
    );
  };

  const removeSkill = (skill: string) => {
    onChange({ ...data, skills: data.skills.filter((s) => s !== skill) });
  };

  const handleManualSkillKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSkill(manualSkill);
      setManualSkill("");
    }
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/hr/ai-resume/upload", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const result = await res.json();
        onChange({
          ...data,
          jdFileUrl: result.url,
          jdFileName: file.name,
        });
      }
    } catch {
      // Handle error silently
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6">
      <div className="space-y-5">
        {/* Role Input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Job Role
          </label>
          <input
            type="text"
            value={data.role}
            onChange={(e) => handleRoleChange(e.target.value)}
            placeholder="e.g. Senior Frontend Engineer"
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400 transition-colors"
          />
        </div>

        {/* Skills Section */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Required Skills
          </label>

          {/* Selected Skills */}
          {data.skills.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {data.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 bg-violet-50 text-violet-700 border border-violet-200 rounded-full px-3 py-1.5 text-xs font-medium"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    className="cursor-pointer hover:text-violet-900 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* AI Suggested Skills */}
          {loadingSkills && (
            <div className="flex items-center gap-2 mb-3">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400" />
              <span className="text-xs text-gray-400">
                Getting AI suggestions…
              </span>
            </div>
          )}

          {suggestedSkills.length > 0 && (
            <div className="mb-3">
              <div className="flex items-center gap-1.5 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-gray-400" />
                <span className="text-xs text-gray-400 font-medium">
                  Suggested skills
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {suggestedSkills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => addSkill(skill)}
                    className="cursor-pointer bg-gray-100 text-gray-600 rounded-full px-3 py-1 text-xs font-medium hover:bg-violet-50 hover:text-violet-700 transition-colors"
                  >
                    <Plus className="w-3 h-3 inline mr-1" />
                    {skill}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Manual Skill Entry */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={manualSkill}
              onChange={(e) => setManualSkill(e.target.value)}
              onKeyDown={handleManualSkillKeyDown}
              placeholder="Add a skill and press Enter"
              className="flex-1 border border-gray-200 rounded-xl px-4 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400 transition-colors"
            />
            <button
              type="button"
              onClick={() => {
                addSkill(manualSkill);
                setManualSkill("");
              }}
              disabled={!manualSkill.trim()}
              className="cursor-pointer p-2 rounded-xl border border-gray-200 text-gray-400 hover:text-gray-600 hover:border-gray-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          {data.skills.length < 2 && data.skills.length > 0 && (
            <p className="text-xs text-gray-400 mt-1.5">
              Add at least {2 - data.skills.length} more skill
              {2 - data.skills.length > 1 ? "s" : ""} to continue
            </p>
          )}
        </div>

        {/* Bio */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Ideal Candidate Bio{" "}
            <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <textarea
            value={data.bio}
            onChange={(e) => onChange({ ...data, bio: e.target.value })}
            placeholder="Brief description of the ideal candidate profile…"
            rows={3}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400 transition-colors"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Job Description{" "}
            <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <textarea
            value={data.description}
            onChange={(e) => onChange({ ...data, description: e.target.value })}
            placeholder="Detailed job description, responsibilities, requirements…"
            rows={4}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400 transition-colors"
          />
        </div>

        {/* File Upload */}
        <div>
          {!showFileUpload && !data.jdFileUrl ? (
            <button
              type="button"
              onClick={() => setShowFileUpload(true)}
              className="cursor-pointer text-xs text-gray-400 hover:text-gray-600 font-medium flex items-center gap-1.5 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Or upload a JD file
            </button>
          ) : data.jdFileUrl && data.jdFileName ? (
            <div className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3">
              <FileText className="w-5 h-5 text-gray-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-700 truncate">
                  {data.jdFileName}
                </p>
                <p className="text-xs text-gray-400">JD file uploaded</p>
              </div>
              <CheckCircle2 className="w-5 h-5 text-gray-500 shrink-0" />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    jdFileUrl: undefined,
                    jdFileName: undefined,
                  })
                }
                className="cursor-pointer text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div>
              <div
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer border border-dashed border-gray-200 rounded-xl px-4 py-6 text-center hover:border-gray-300 hover:bg-gray-50/50 transition-all"
              >
                {uploading ? (
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                    <span className="text-sm text-gray-400">Uploading…</span>
                  </div>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs text-gray-400">
                      Click to upload a JD file (PDF, DOC, DOCX)
                    </p>
                  </>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => setShowFileUpload(false)}
                className="cursor-pointer text-xs text-gray-400 hover:text-gray-500 mt-2 transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Continue Button */}
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onNext}
            disabled={!canContinue}
            className="cursor-pointer inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors"
          >
            Continue
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
