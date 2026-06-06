"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import {
  User,
  Camera,
  Briefcase,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Check,
  Loader2,
  Upload,
  X,
} from "lucide-react";

interface Props {
  user: {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    designation: string | null;
    department: string | null;
    role?: string;
  };
}

interface FormData {
  name: string;
  dobDay: string;
  dobMonth: string;
  dobYear: string;
  phone: string;
  bio: string;
  designation: string;
  department: string;
}

const STEPS = [
  { id: 1, label: "Personal", icon: User },
  { id: 2, label: "Work", icon: Briefcase },
  { id: 3, label: "Photo", icon: Camera },
];

const DEPARTMENTS = [
  "Engineering",
  "Product",
  "Design",
  "Marketing",
  "Sales",
  "HR & People",
  "Finance",
  "Operations",
  "Legal",
  "Customer Success",
];

const AVATARS = [
  "👩‍💼",
  "👨‍💼",
  "👩‍💻",
  "👨‍💻",
  "👩‍🎨",
  "👨‍🎨",
  "👩‍🔬",
  "👨‍🔬",
  "🦸‍♀️",
  "🦸‍♂️",
  "🧑‍💼",
  "🧑‍💻",
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function getDaysInMonth(month: number, year: number) {
  return new Date(year, month, 0).getDate();
}

function fireFlowers() {
  const colors = [
    "#f472b6",
    "#a78bfa",
    "#34d399",
    "#fbbf24",
    "#f87171",
    "#60a5fa",
  ];
  const emojis = ["🌸", "🌺", "🌼", "🌻", "🌹", "💐", "✨", "🎊"];
  const shapes = emojis.map((e) =>
    confetti.shapeFromText({ text: e, scalar: 2 }),
  );

  confetti({
    particleCount: 60,
    angle: 60,
    spread: 55,
    origin: { x: 0, y: 0.65 },
    colors,
    scalar: 1.2,
  });
  confetti({
    particleCount: 60,
    angle: 120,
    spread: 55,
    origin: { x: 1, y: 0.65 },
    colors,
    scalar: 1.2,
  });
  confetti({
    particleCount: 20,
    angle: 60,
    spread: 60,
    origin: { x: 0, y: 0.7 },
    shapes,
    scalar: 2,
    flat: true,
  });
  confetti({
    particleCount: 20,
    angle: 120,
    spread: 60,
    origin: { x: 1, y: 0.7 },
    shapes,
    scalar: 2,
    flat: true,
  });
  setTimeout(
    () =>
      confetti({
        particleCount: 80,
        spread: 120,
        origin: { y: 0 },
        colors,
        scalar: 1.1,
      }),
    250,
  );
  setTimeout(
    () =>
      confetti({
        particleCount: 30,
        spread: 100,
        origin: { y: 0 },
        shapes,
        scalar: 2,
        flat: true,
      }),
    400,
  );
}

export default function OnboardingModal({ user }: Props) {
  const isEmployee = user.role === "USER";
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [pasteUrl, setPasteUrl] = useState("");
  const [photoMode, setPhotoMode] = useState<"avatar" | "upload" | "url">(
    "avatar",
  );
  const [form, setForm] = useState<FormData>({
    name: user.name ?? "",
    dobDay: "",
    dobMonth: "",
    dobYear: "",
    phone: user.phone ?? "",
    bio: "",
    designation: user.designation ?? "",
    department: user.department ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>(
    {},
  );

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 60 }, (_, i) => currentYear - 18 - i);
  const daysInMonth =
    form.dobMonth && form.dobYear
      ? getDaysInMonth(parseInt(form.dobMonth), parseInt(form.dobYear))
      : 31;
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const set = (k: keyof FormData, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const validateStep1 = () => {
    const e: Partial<Record<keyof FormData, string>> = {};
    if (!form.name.trim()) e.name = "Full name is required";
    if (!form.dobDay || !form.dobMonth || !form.dobYear)
      e.dobDay = "Date of birth is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e: Partial<Record<keyof FormData, string>> = {};
    if (!isEmployee && !form.designation.trim()) e.designation = "Designation is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setStep((s) => s + 1);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 900_000) {
      alert("Image too large. Please choose one under 600KB.");
      return;
    }

    setUploadingFile(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/user/upload-avatar", {
      method: "POST",
      body: fd,
    });
    if (res.ok) {
      const { image } = await res.json();
      setUploadedImage(image);
      setSelectedAvatar(null);
      setPasteUrl("");
    }
    setUploadingFile(false);
    e.target.value = "";
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const dateOfBirth =
      form.dobYear && form.dobMonth && form.dobDay
        ? `${form.dobYear}-${form.dobMonth.padStart(2, "0")}-${form.dobDay.padStart(2, "0")}`
        : null;

    const imageValue = uploadedImage
      ? uploadedImage
      : selectedAvatar
        ? `emoji:${selectedAvatar}`
        : pasteUrl || null;

    const payload = {
      name: form.name,
      dateOfBirth,
      phone: form.phone,
      bio: form.bio,
      designation: form.designation,
      department: form.department,
      image: imageValue,
    };

    const res = await fetch("/api/user/complete-onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      setDone(true);
      setTimeout(() => fireFlowers(), 100);
      setTimeout(() => fireFlowers(), 900);
      setTimeout(() => router.refresh(), 3500);
    }
    setSubmitting(false);
  };

  const firstName = form.name.split(" ")[0] || user.email.split("@")[0];

  const previewImage =
    uploadedImage ??
    (selectedAvatar ? `emoji:${selectedAvatar}` : pasteUrl || null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
        {done ? (
          <div className="flex flex-col items-center justify-center py-16 px-8 text-center">
            <div className="w-20 h-20 rounded-full bg-linear-to-br from-violet-400 to-indigo-500 flex items-center justify-center mb-5 shadow-lg shadow-violet-200">
              <Sparkles className="w-9 h-9 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Welcome aboard, {firstName}! 🎉
            </h2>
            <p className="text-gray-500 text-sm max-w-xs">
              Your profile is all set. You&apos;re ready to get started!
            </p>
            <div className="mt-6 flex items-center gap-1.5 text-xs text-gray-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Taking you to
              your dashboard…
            </div>
          </div>
        ) : (
          <>
            {/* Gradient header */}
            <div className="bg-linear-to-br from-violet-600 to-indigo-600 px-7 pt-7 pb-10 text-white">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span className="text-sm font-medium opacity-90">Kiwi HR</span>
              </div>
              <h1 className="text-xl font-bold leading-snug">
                Welcome, {firstName}! 👋
              </h1>
              <p className="text-sm opacity-80 mt-1">
                Complete your profile to get started.
              </p>

              <div className="flex items-center gap-2 mt-5">
                {STEPS.map((s, i) => (
                  <div key={s.id} className="flex items-center gap-2">
                    <button
                      onClick={() => step > s.id && setStep(s.id)}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                        step === s.id
                          ? "bg-white text-violet-700"
                          : step > s.id
                            ? "bg-white/30 text-white cursor-pointer hover:bg-white/40"
                            : "bg-white/15 text-white/60 cursor-default"
                      }`}
                    >
                      {step > s.id ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <s.icon className="w-3 h-3" />
                      )}
                      {s.label}
                    </button>
                    {i < STEPS.length - 1 && (
                      <div
                        className={`w-4 h-px ${step > s.id ? "bg-white/50" : "bg-white/20"}`}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="-mt-5 mx-4 bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
              {/* ── Step 1: Personal ── */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                      Full Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      value={form.name}
                      onChange={(e) => set("name", e.target.value)}
                      placeholder="Aakash Kumar"
                      className={`w-full h-10 px-3.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-shadow ${errors.name ? "border-red-300 bg-red-50" : "border-gray-200"}`}
                    />
                    {errors.name && (
                      <p className="text-xs text-red-500 mt-1">{errors.name}</p>
                    )}
                  </div>

                  {/* Custom DOB Picker */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                      Date of Birth <span className="text-red-400">*</span>
                    </label>
                    <div
                      className={`flex gap-2 p-1 rounded-xl border transition-shadow ${errors.dobDay ? "border-red-300 bg-red-50" : "border-gray-200"} focus-within:ring-2 focus-within:ring-violet-500 focus-within:border-transparent`}
                    >
                      {/* Day */}
                      <select
                        value={form.dobDay}
                        onChange={(e) => set("dobDay", e.target.value)}
                        className="flex-1 h-9 px-2 text-sm text-gray-700 bg-transparent focus:outline-none appearance-none cursor-pointer"
                      >
                        <option value="">Day</option>
                        {days.map((d) => (
                          <option key={d} value={String(d)}>
                            {String(d).padStart(2, "0")}
                          </option>
                        ))}
                      </select>
                      <div className="w-px bg-gray-200 my-1.5" />
                      {/* Month */}
                      <select
                        value={form.dobMonth}
                        onChange={(e) => set("dobMonth", e.target.value)}
                        className="flex-2 h-9 px-2 text-sm text-gray-700 bg-transparent focus:outline-none appearance-none cursor-pointer"
                      >
                        <option value="">Month</option>
                        {MONTHS.map((m, i) => (
                          <option key={m} value={String(i + 1)}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <div className="w-px bg-gray-200 my-1.5" />
                      {/* Year */}
                      <select
                        value={form.dobYear}
                        onChange={(e) => set("dobYear", e.target.value)}
                        className="flex-[1.5] h-9 px-2 text-sm text-gray-700 bg-transparent focus:outline-none appearance-none cursor-pointer"
                      >
                        <option value="">Year</option>
                        {years.map((y) => (
                          <option key={y} value={String(y)}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                    {errors.dobDay && (
                      <p className="text-xs text-red-500 mt-1">
                        {errors.dobDay}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                      Phone Number
                    </label>
                    <div className="flex rounded-xl border border-gray-200 overflow-hidden focus-within:ring-2 focus-within:ring-violet-500 focus-within:border-transparent">
                      <span className="flex items-center px-3 bg-gray-50 text-sm text-gray-500 border-r border-gray-200 shrink-0">
                        🇮🇳 +91
                      </span>
                      <input
                        value={form.phone.replace(/^\+91\s?/, "")}
                        onChange={(e) =>
                          set(
                            "phone",
                            "+91 " +
                              e.target.value.replace(/\D/g, "").slice(0, 10),
                          )
                        }
                        placeholder="9876543210"
                        className="flex-1 h-10 px-3 text-sm focus:outline-none bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                      About You{" "}
                      <span className="text-gray-400 normal-case font-normal">
                        (optional)
                      </span>
                    </label>
                    <textarea
                      value={form.bio}
                      onChange={(e) => set("bio", e.target.value)}
                      rows={2}
                      placeholder="A brief intro about yourself…"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent resize-none"
                    />
                  </div>
                </div>
              )}

              {/* ── Step 2: Work ── */}
              {step === 2 && (
                <div className="space-y-4">
                  {isEmployee && (
                    <div className="flex items-start gap-2 bg-violet-50 border border-violet-100 rounded-xl px-3.5 py-3">
                      <span className="text-violet-500 mt-0.5">ℹ️</span>
                      <p className="text-xs text-violet-700">Your role and department were set by your HR team. You can update them later from your profile.</p>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                      Job Title / Designation{" "}
                      {!isEmployee && <span className="text-red-400">*</span>}
                    </label>
                    <input
                      value={form.designation}
                      onChange={(e) => set("designation", e.target.value)}
                      placeholder="HR Manager"
                      readOnly={isEmployee}
                      className={`w-full h-10 px-3.5 rounded-xl border text-sm focus:outline-none transition-shadow ${isEmployee ? "bg-gray-50 text-gray-500 cursor-default border-gray-100" : `focus:ring-2 focus:ring-violet-500 focus:border-transparent ${errors.designation ? "border-red-300 bg-red-50" : "border-gray-200"}`}`}
                    />
                    {errors.designation && (
                      <p className="text-xs text-red-500 mt-1">
                        {errors.designation}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                      Department
                    </label>
                    {isEmployee ? (
                      <div className="h-10 px-3.5 rounded-xl border border-gray-100 bg-gray-50 flex items-center text-sm text-gray-500">
                        {form.department || "Not assigned"}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {DEPARTMENTS.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => set("department", d)}
                            className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all text-left ${
                              form.department === d
                                ? "border-violet-500 bg-violet-50 text-violet-700"
                                : "border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50"
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── Step 3: Photo ── */}
              {step === 3 && (
                <div className="space-y-4">
                  {/* Mode tabs */}
                  <div className="flex gap-1 p-1 bg-gray-100 rounded-xl">
                    {(["avatar", "upload", "url"] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => setPhotoMode(m)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                          photoMode === m
                            ? "bg-white text-violet-700 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        {m === "avatar"
                          ? "Emoji Avatar"
                          : m === "upload"
                            ? "Upload Photo"
                            : "Paste URL"}
                      </button>
                    ))}
                  </div>

                  {/* Avatar picker */}
                  {photoMode === "avatar" && (
                    <div className="grid grid-cols-6 gap-2">
                      {AVATARS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            setSelectedAvatar(emoji);
                            setUploadedImage(null);
                            setPasteUrl("");
                          }}
                          className={`h-11 rounded-xl text-2xl flex items-center justify-center transition-all border-2 ${
                            selectedAvatar === emoji
                              ? "border-violet-500 bg-violet-50 scale-110 shadow-md"
                              : "border-transparent bg-gray-50 hover:bg-gray-100"
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* File upload */}
                  {photoMode === "upload" && (
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      {uploadedImage ? (
                        <div className="relative w-24 h-24 mx-auto">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={uploadedImage}
                            alt="uploaded"
                            className="w-24 h-24 rounded-2xl object-cover border-2 border-violet-300"
                          />
                          <button
                            onClick={() => setUploadedImage(null)}
                            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingFile}
                          className="w-full border-2 border-dashed border-gray-200 rounded-2xl p-8 flex flex-col items-center gap-3 hover:border-violet-300 hover:bg-violet-50 transition-all group"
                        >
                          {uploadingFile ? (
                            <Loader2 className="w-8 h-8 animate-spin text-violet-400" />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-violet-100 flex items-center justify-center group-hover:bg-violet-200 transition-colors">
                              <Upload className="w-5 h-5 text-violet-600" />
                            </div>
                          )}
                          <div className="text-center">
                            <p className="text-sm font-semibold text-gray-700">
                              {uploadingFile
                                ? "Uploading…"
                                : "Click to upload photo"}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              PNG, JPG, WEBP — max 600KB
                            </p>
                          </div>
                        </button>
                      )}
                    </div>
                  )}

                  {/* URL paste */}
                  {photoMode === "url" && (
                    <input
                      value={pasteUrl}
                      onChange={(e) => {
                        setPasteUrl(e.target.value);
                        setSelectedAvatar(null);
                        setUploadedImage(null);
                      }}
                      placeholder="https://…/photo.jpg"
                      className="w-full h-10 px-3.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                    />
                  )}

                  {/* Preview */}
                  {previewImage && (
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="w-12 h-12 rounded-full overflow-hidden bg-white border border-gray-200 flex items-center justify-center text-2xl shrink-0">
                        {previewImage.startsWith("emoji:") ? (
                          <span>{previewImage.replace("emoji:", "")}</span>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={previewImage}
                            alt="preview"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          {form.name}
                        </p>
                        <p className="text-xs text-gray-400">
                          {form.designation}
                        </p>
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-gray-400 text-center">
                    You can always update your photo later from settings.
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-7 py-5">
              {step > 1 ? (
                <button
                  onClick={() => setStep((s) => s - 1)}
                  className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>
              ) : (
                <div />
              )}

              {step < 3 ? (
                <button
                  onClick={handleNext}
                  className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors shadow-sm shadow-violet-200"
                >
                  Continue <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors shadow-sm shadow-violet-200"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Saving…
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" /> Complete Setup
                    </>
                  )}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
