"use client";

import { useState } from "react";
import { Bell, CheckCircle2, X, Sparkles } from "lucide-react";

interface Props {
  batchId: string;
  resumeCount: number;
  title: string;
  onDone: (enabled: boolean) => void;
}

const LS_KEY = "kiwi_pending_batches";

function addPendingBatch(batchId: string, title: string) {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const arr: { batchId: string; title: string }[] = raw ? JSON.parse(raw) : [];
    if (!arr.some((b) => b.batchId === batchId)) {
      arr.push({ batchId, title });
    }
    localStorage.setItem(LS_KEY, JSON.stringify(arr));
  } catch {
    /* ignore */
  }
}

export default function NotificationModal({ batchId, resumeCount, title, onDone }: Props) {
  const [status, setStatus] = useState<"idle" | "requesting" | "granted" | "denied">("idle");

  const handleEnable = async () => {
    setStatus("requesting");
    try {
      const permission = await Notification.requestPermission();
      addPendingBatch(batchId, title);
      if (permission === "granted") {
        setStatus("granted");
        setTimeout(() => onDone(true), 1200);
      } else {
        setStatus("denied");
        setTimeout(() => onDone(false), 1200);
      }
    } catch {
      addPendingBatch(batchId, title);
      setStatus("denied");
      setTimeout(() => onDone(false), 1200);
    }
  };

  const handleSkip = () => {
    addPendingBatch(batchId, title);
    onDone(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)" }}
      />

      {/* Modal card */}
      <div
        className="relative w-full max-w-md rounded-2xl overflow-hidden"
        style={{
          background: "rgba(255,255,255,0.97)",
          border: "1px solid rgba(0,0,0,0.06)",
          boxShadow: "0 25px 60px rgba(0,0,0,0.25), 0 0 0 1px rgba(255,255,255,0.1) inset",
        }}
      >
        {/* Close */}
        <button
          type="button"
          onClick={handleSkip}
          className="cursor-pointer absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center text-gray-300 hover:text-gray-500 hover:bg-gray-100 transition-all z-10"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top accent */}
        <div
          className="h-1.5"
          style={{ background: "linear-gradient(90deg, #7c5cf6, #a78bfa, #c4b5fd)" }}
        />

        <div className="px-8 pt-8 pb-7 text-center">
          {/* Animated bell */}
          <div className="mb-5 flex justify-center">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, #f3f0ff, #ede9fe)",
                border: "1px solid #ddd6fe",
              }}
            >
              <Bell
                className="w-7 h-7"
                style={{ color: "#7c5cf6", animation: "bellSwing 2s ease-in-out infinite" }}
              />
            </div>
          </div>

          {/* Badge */}
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-4"
            style={{ background: "#f0fdf4", border: "1px solid #bbf7d0" }}
          >
            <Sparkles className="w-3 h-3" style={{ color: "#166534" }} />
            <span className="text-[11px] font-semibold" style={{ color: "#166534" }}>
              {resumeCount} resume{resumeCount === 1 ? "" : "s"} submitted
            </span>
          </div>

          <h3 className="text-[20px] font-bold leading-tight mb-2" style={{ color: "#111827" }}>
            Your resumes are being analyzed
          </h3>

          <p className="text-[13px] leading-relaxed mb-6" style={{ color: "#6b7280" }}>
            {resumeCount} resume{resumeCount === 1 ? " is" : "s are"} being processed in the
            background. We&apos;ll notify you when the report is ready.
          </p>

          {status === "granted" ? (
            <div className="flex items-center justify-center gap-2 py-3">
              <CheckCircle2 className="w-5 h-5" style={{ color: "#166534" }} />
              <span className="text-[14px] font-semibold" style={{ color: "#166534" }}>
                Notifications enabled!
              </span>
            </div>
          ) : status === "denied" ? (
            <div className="py-3">
              <p className="text-[13px]" style={{ color: "#6b7280" }}>
                No worries — check progress anytime in History.
              </p>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={handleEnable}
                disabled={status === "requesting"}
                className="cursor-pointer w-full inline-flex items-center justify-center gap-2 text-white text-[14px] font-semibold px-6 py-3 rounded-xl transition-all disabled:opacity-60"
                style={{ background: "#111" }}
              >
                <Bell className="w-4 h-4" />
                {status === "requesting" ? "Requesting…" : "Enable Notifications"}
              </button>

              <button
                type="button"
                onClick={handleSkip}
                className="cursor-pointer mt-3 text-[13px] font-medium transition-colors"
                style={{ color: "#9ca3af" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#6b7280")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#9ca3af")}
              >
                No thanks, I&apos;ll check back later
              </button>
            </>
          )}
        </div>

        <div className="px-8 pb-5">
          <div
            className="rounded-xl px-4 py-3 flex items-center gap-3"
            style={{ background: "#fafafa", border: "1px solid #f1f3f5" }}
          >
            <div
              className="w-2 h-2 rounded-full shrink-0 animate-pulse"
              style={{ background: "#fbbf24" }}
            />
            <p className="text-[12px]" style={{ color: "#9ca3af" }}>
              Processing will continue even if you close this page
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes bellSwing {
          0%, 100% { transform: rotate(0deg); }
          10% { transform: rotate(12deg); }
          20% { transform: rotate(-10deg); }
          30% { transform: rotate(6deg); }
          40% { transform: rotate(-4deg); }
          50% { transform: rotate(0deg); }
        }
      `}</style>
    </div>
  );
}
