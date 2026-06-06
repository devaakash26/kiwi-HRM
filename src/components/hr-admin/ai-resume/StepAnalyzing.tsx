"use client";

import { useEffect, useRef, useState } from "react";

const STATUS_MESSAGES = [
  "Parsing resume document…",
  "Extracting candidate information…",
  "Identifying skills and competencies…",
  "Matching with job requirements…",
  "Evaluating experience relevance…",
  "Calculating compatibility score…",
  "Generating detailed report…",
];

const TOTAL_DURATION = 60; // seconds
const MESSAGE_INTERVAL = Math.floor(
  (TOTAL_DURATION * 1000) / STATUS_MESSAGES.length
); // ~8.5 seconds each

interface Props {
  onComplete: () => void;
}

export default function StepAnalyzing({ onComplete }: Props) {
  const [elapsed, setElapsed] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);
  const onCompleteRef = useRef(onComplete);

  // Keep ref up to date
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Timer: tick every second
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (next >= TOTAL_DURATION) {
          clearInterval(interval);
          onCompleteRef.current();
          return TOTAL_DURATION;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Rotate status messages
  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((prev) =>
        prev < STATUS_MESSAGES.length - 1 ? prev + 1 : prev
      );
    }, MESSAGE_INTERVAL);

    return () => clearInterval(interval);
  }, []);

  const progress = Math.min((elapsed / TOTAL_DURATION) * 100, 100);
  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;
  const timeDisplay = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="bg-white rounded-2xl border border-gray-100 p-8 w-full max-w-md">
        <div className="text-center space-y-6">
          {/* Animated dots loader */}
          <div className="flex justify-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-2 h-2 rounded-full bg-gray-300"
                style={{
                  animation: "pulse-dot 1.4s ease-in-out infinite",
                  animationDelay: `${i * 0.2}s`,
                }}
              />
            ))}
          </div>

          {/* Current status message */}
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2">
              <span className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
              <p className="text-sm text-gray-500">
                {STATUS_MESSAGES[messageIndex]}
              </p>
            </div>
            <p className="text-xs text-gray-400">
              Analyzing resume against job requirements
            </p>
          </div>

          {/* Progress bar */}
          <div className="space-y-2">
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gray-900 rounded-full transition-all duration-1000 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400 tabular-nums">
                {Math.round(progress)}%
              </span>
              <span className="text-xs text-gray-400 tabular-nums">
                {timeDisplay}
              </span>
            </div>
          </div>

          {/* Step indicator dots */}
          <div className="flex justify-center gap-1">
            {STATUS_MESSAGES.map((_, i) => (
              <span
                key={i}
                className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                  i <= messageIndex ? "bg-gray-400" : "bg-gray-200"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Keyframe animation for the loading dots */}
        <style>{`
          @keyframes pulse-dot {
            0%, 80%, 100% {
              opacity: 0.3;
              transform: scale(0.8);
            }
            40% {
              opacity: 1;
              transform: scale(1);
            }
          }
        `}</style>
      </div>
    </div>
  );
}
