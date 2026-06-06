"use client";

import { useCallback, useRef, useState } from "react";
import {
  Upload,
  FileText,
  CheckCircle2,
  ChevronLeft,
  Loader2,
  Sparkles,
} from "lucide-react";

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

export default function StepResumeUpload({
  resumeUrl,
  resumeFileName,
  onUploaded,
  onNext,
  onBack,
}: Props) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);

      // Validate file type
      if (file.type !== "application/pdf") {
        setError("Only PDF files are accepted.");
        return;
      }

      // Validate file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        setError("File size must be less than 10MB.");
        return;
      }

      setUploading(true);
      setUploadProgress(0);
      setFileSize(file.size);

      // Simulate progress updates while uploading
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + Math.random() * 15;
        });
      }, 200);

      try {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/hr/ai-resume/upload", {
          method: "POST",
          body: formData,
        });

        clearInterval(progressInterval);

        if (res.ok) {
          const result = await res.json();
          setUploadProgress(100);
          setTimeout(() => {
            onUploaded(result.url, file.name);
          }, 300);
        } else {
          setError("Upload failed. Please try again.");
          setUploadProgress(0);
        }
      } catch {
        clearInterval(progressInterval);
        setError("Upload failed. Please check your connection and try again.");
        setUploadProgress(0);
      } finally {
        setUploading(false);
      }
    },
    [onUploaded]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const isUploaded = !!resumeUrl && !!resumeFileName;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6">
      <div className="space-y-5">
        {/* Header */}
        <div>
          <h3 className="text-sm font-semibold text-gray-900 mb-1">
            Upload Resume
          </h3>
          <p className="text-xs text-gray-400">
            Upload the candidate&apos;s resume to analyze against the job
            description.
          </p>
        </div>

        {/* Drop Zone or Uploaded File */}
        {isUploaded ? (
          <div className="border border-gray-100 rounded-2xl p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6 text-gray-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">
                  {resumeFileName}
                </p>
                {fileSize && (
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formatFileSize(fileSize)} · PDF
                  </p>
                )}
              </div>
              <CheckCircle2 className="w-5 h-5 text-gray-500 shrink-0" />
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer mt-3 text-xs text-gray-400 hover:text-gray-600 font-medium transition-colors"
            >
              Replace file
            </button>
          </div>
        ) : (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => !uploading && fileInputRef.current?.click()}
            className={`cursor-pointer border-2 border-dashed rounded-2xl p-12 text-center transition-all ${
              dragOver
                ? "border-violet-300 bg-violet-50/30"
                : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/30"
            }`}
          >
            {uploading ? (
              <div className="space-y-4">
                <Loader2 className="w-10 h-10 text-gray-300 mx-auto animate-spin" />
                <div>
                  <p className="text-sm text-gray-500 mb-3">
                    Uploading resume…
                  </p>
                  <div className="w-48 mx-auto h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gray-900 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(uploadProgress, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    {Math.round(uploadProgress)}%
                  </p>
                </div>
              </div>
            ) : (
              <>
                <Upload className="w-10 h-10 text-gray-300 mx-auto mb-4" />
                <p className="text-sm text-gray-500 mb-1">
                  Drag and drop your resume here
                </p>
                <p className="text-xs text-gray-400">
                  or click to browse · PDF only · Max 10MB
                </p>
              </>
            )}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-2 bg-gray-50 rounded-xl px-4 py-3">
            <p className="text-xs text-gray-500">{error}</p>
          </div>
        )}

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-700 px-4 py-2.5 rounded-xl hover:bg-gray-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!isUploaded}
            className="cursor-pointer inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Analyze Resume
          </button>
        </div>
      </div>
    </div>
  );
}
