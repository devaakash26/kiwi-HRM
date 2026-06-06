"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import BannerCanvas from "./BannerCanvas";

const STATUS_MESSAGES = [
  "Parsing resume document…",
  "Extracting candidate information…",
  "Identifying skills and competencies…",
  "Matching with job requirements…",
  "Evaluating experience relevance…",
  "Calculating compatibility score…",
  "Generating detailed report…",
];

const TOTAL_DURATION = 60;
const MSG_INTERVAL = Math.floor((TOTAL_DURATION * 1000) / STATUS_MESSAGES.length);

interface Props { onComplete: () => void; }

export default function StepAnalyzing({ onComplete }: Props) {
  const [elapsed, setElapsed] = useState(0);
  const [msgIdx, setMsgIdx] = useState(0);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    const iv = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (next >= TOTAL_DURATION) { clearInterval(iv); onCompleteRef.current(); return TOTAL_DURATION; }
        return next;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const iv = setInterval(() => {
      setMsgIdx((prev) => (prev < STATUS_MESSAGES.length - 1 ? prev + 1 : prev));
    }, MSG_INTERVAL);
    return () => clearInterval(iv);
  }, []);

  const progress = Math.min((elapsed / TOTAL_DURATION) * 100, 100);
  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;
  const timeDisplay = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return (
    <div className="relative overflow-hidden flex items-center justify-center" style={{ minHeight: "calc(100vh - 56px)" }}>
      {/* Reuse the same canvas animation as the banners */}
      <BannerCanvas />

      {/* Content */}
      <div className="relative z-10 text-center px-8 max-w-sm w-full">
        {/* Chip */}
        <div className="flex justify-center mb-10">
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md"
            style={{ background: "rgba(255,255,255,0.06)", border: "0.5px solid rgba(255,255,255,0.12)" }}
          >
            <Sparkles className="w-3 h-3" style={{ color: "rgba(255,255,255,0.4)" }} />
            <span className="text-[11px] font-medium tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.45)" }}>
              AI Resume Checker
            </span>
          </div>
        </div>

        {/* Pulsing rings */}
        <div className="relative w-20 h-20 mx-auto mb-9">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              border: "1px solid rgba(255,255,255,0.1)",
              animation: "slowRingPing 2.6s cubic-bezier(0,0,0.2,1) infinite",
            }}
          />
          <div
            className="absolute inset-2.5 rounded-full"
            style={{
              border: "1px solid rgba(167,139,250,0.15)",
              animation: "slowRingPing 2.6s cubic-bezier(0,0,0.2,1) infinite",
              animationDelay: "0.65s",
            }}
          />
          <div
            className="absolute inset-5 rounded-full flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.05)", border: "0.5px solid rgba(255,255,255,0.12)" }}
          >
            {/* Three dots */}
            <div className="flex items-center gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    background: "rgba(255,255,255,0.5)",
                    animation: "dotBounce 1.4s ease-in-out infinite",
                    animationDelay: `${i * 0.22}s`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Headline */}
        <h3 className="text-xl font-bold text-white mb-2 tracking-tight">Analyzing Resume</h3>

        {/* Rotating status */}
        <div className="h-5 flex items-center justify-center mb-9">
          <p
            key={msgIdx}
            className="text-[13px]"
            style={{ color: "rgba(255,255,255,0.35)", animation: "fadeSlideUp 0.35s ease-out" }}
          >
            {STATUS_MESSAGES[msgIdx]}
          </p>
        </div>

        {/* Progress */}
        <div className="w-72 mx-auto">
          <div className="h-0.5 rounded-full overflow-hidden mb-2" style={{ background: "rgba(255,255,255,0.08)" }}>
            <div
              className="h-full rounded-full transition-all duration-1000 ease-linear"
              style={{
                width: `${progress}%`,
                background: "linear-gradient(90deg, rgba(139,92,246,0.8) 0%, rgba(99,102,241,0.95) 100%)",
              }}
            />
          </div>
          <div className="flex items-center justify-between" style={{ color: "rgba(255,255,255,0.2)" }}>
            <span className="text-[12px] tabular-nums">{Math.round(progress)}% complete</span>
            <span className="text-[12px] tabular-nums">{timeDisplay}</span>
          </div>
        </div>

        {/* Step progress dots */}
        <div className="flex justify-center gap-1.5 mt-7">
          {STATUS_MESSAGES.map((_, i) => (
            <span
              key={i}
              className="rounded-full transition-all duration-500"
              style={{
                width: i <= msgIdx ? "16px" : "6px",
                height: "6px",
                background: i <= msgIdx ? "rgba(167,139,250,0.55)" : "rgba(255,255,255,0.1)",
              }}
            />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes slowRingPing {
          0% { transform: scale(1); opacity: 0.6; }
          70%, 100% { transform: scale(1.6); opacity: 0; }
        }
        @keyframes dotBounce {
          0%, 80%, 100% { opacity: 0.25; transform: scale(0.75); }
          40% { opacity: 1; transform: scale(1); }
        }
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
