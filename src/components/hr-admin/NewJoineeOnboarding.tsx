"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Briefcase,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Check,
  Loader2,
  Sparkles,
  UserPlus,
  Copy,
  CheckCheck,
  AlertCircle,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────
interface FormData {
  // Step 1 — Personal
  name: string;
  email: string;
  phone: string;
  gender: string;
  dateOfBirth: string;
  // Step 2 — Employment
  department: string;
  designation: string;
  employmentType: string;
  joiningDate: string;
  employeeId: string;
  // Step 3 — Extra
  bio: string;
}

interface CreatedEmployee {
  id: string;
  name: string;
  email: string;
  designation: string;
  department: string;
  tempPassword: string;
}

const DEPARTMENTS = [
  "Engineering",
  "Product",
  "Design",
  "Marketing",
  "Sales",
  "Finance",
  "HR",
  "Operations",
  "Legal",
  "Customer Success",
];

const EMPLOYMENT_TYPES = [
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERN", label: "Intern" },
];

const GENDERS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Prefer not to say" },
];

// ── Step config ────────────────────────────────────────
const STEPS = [
  { id: 1, label: "Personal Info", icon: User },
  { id: 2, label: "Employment", icon: Briefcase },
  { id: 3, label: "Finishing Touch", icon: Sparkles },
];

function Field({
  label,
  required,
  children,
  hint,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  type = "text",
  icon: Icon,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  icon?: React.ElementType;
  disabled?: boolean;
}) {
  return (
    <div className="relative">
      {Icon && (
        <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
      )}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full h-12 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition-all disabled:opacity-50 shadow-sm ${Icon ? "pl-11 pr-4" : "px-4"}`}
      />
    </div>
  );
}

function Select({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full h-12 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 px-4 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition-all appearance-none shadow-sm cursor-pointer"
    >
      <option value="">{placeholder ?? "Select…"}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

// ── Main component ────────────────────────────────────
export default function NewJoineeOnboarding() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedEmployee | null>(null);
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState<FormData>(() => ({
    name: "",
    email: "",
    phone: "",
    gender: "",
    dateOfBirth: "",
    department: "",
    designation: "",
    employmentType: "FULL_TIME",
    joiningDate: new Date().toISOString().split("T")[0],
    employeeId: `EMP${String(Date.now()).slice(-5)}`,
    bio: "",
  }));

  const set = (k: keyof FormData) => (v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  // ── Validation ─────────────────────────────────────
  function canProceed() {
    if (step === 1) return form.name.trim() && form.email.trim();
    if (step === 2) return form.designation.trim() && form.department;
    return true;
  }

  // ── Submit ─────────────────────────────────────────
  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/hr/onboard-employee", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to onboard employee");
      setCreated(data);
      setStep(4); // success state
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  function copyPassword() {
    if (!created) return;
    navigator.clipboard.writeText(created.tempPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // ── Success screen ─────────────────────────────────
  if (step === 4 && created) {
    return (
      <div className="min-h-full flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl p-8 w-full max-w-md text-center">
          {/* Celebration circle */}
          <div className="w-20 h-20 rounded-full bg-linear-to-br from-violet-500 to-indigo-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-violet-200">
            <Check className="w-10 h-10 text-white stroke-2" />
          </div>

          <h2 className="text-xl font-bold text-gray-900 mb-1">
            Welcome aboard, {created.name.split(" ")[0]}! 🎉
          </h2>
          <p className="text-sm text-gray-500 mb-6">
            Employee profile created successfully. Share the login credentials
            below.
          </p>

          {/* Credentials card */}
          <div className="bg-gray-50 rounded-2xl p-5 text-left space-y-3 mb-6">
            <div>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-0.5">
                Email
              </p>
              <p className="text-sm font-semibold text-gray-800">
                {created.email}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-0.5">
                Temporary Password
              </p>
              <div className="flex items-center gap-2">
                <code className="text-sm font-bold text-violet-700 bg-violet-50 px-3 py-1.5 rounded-lg flex-1">
                  {created.tempPassword}
                </code>
                <button
                  onClick={copyPassword}
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-200 transition-colors"
                >
                  {copied ? (
                    <CheckCheck className="w-4 h-4 text-green-500" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-400" />
                  )}
                </button>
              </div>
            </div>
            <p className="text-[11px] text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
              ⚠️ Share this password securely. The employee must change it on
              first login.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => {
                setCreated(null);
                setStep(1);
                setForm({
                  name: "",
                  email: "",
                  phone: "",
                  gender: "",
                  dateOfBirth: "",
                  department: "",
                  designation: "",
                  employmentType: "FULL_TIME",
                  joiningDate: new Date().toISOString().split("T")[0],
                  employeeId: `EMP${String(Date.now()).slice(-5)}`,
                  bio: "",
                });
              }}
              className="flex-1 h-10 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Add Another
            </button>
            <button
              onClick={() => router.push("/dashboard")}
              className="flex-1 h-10 rounded-xl bg-violet-600 hover:bg-violet-700 text-sm font-semibold text-white transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full flex flex-col items-center px-4 py-6 md:py-10 bg-gray-50">
      {/* Page header */}
      <div className="w-full max-w-4xl mb-6 md:mb-8">
        <div className="flex items-center gap-2 text-violet-600 mb-1.5">
          <UserPlus className="w-4 h-4" />
          <span className="text-xs font-bold uppercase tracking-widest">
            New Employee
          </span>
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
          Onboard a New Joinee
        </h1>
        <p className="text-sm text-gray-500 mt-1.5 hidden sm:block">
          Set up a profile and system access for your new team member in
          minutes.
        </p>
      </div>

      <div className="w-full max-w-4xl">
        {/* Step indicator */}
        <div className="flex items-center mb-6 md:mb-8">
          {STEPS.map((s, i) => {
            const done = step > s.id;
            const active = step === s.id;
            const Icon = s.icon;
            return (
              <div
                key={s.id}
                className="flex items-center flex-1 last:flex-none"
              >
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      done
                        ? "bg-violet-600 text-white"
                        : active
                          ? "bg-violet-600 text-white ring-4 ring-violet-100"
                          : "bg-white border-2 border-gray-200 text-gray-400"
                    }`}
                  >
                    {done ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-bold hidden sm:block ${
                      active
                        ? "text-violet-600"
                        : done
                          ? "text-gray-600"
                          : "text-gray-400"
                    }`}
                  >
                    {s.label}
                  </span>
                  {active && (
                    <span className="text-[11px] font-bold text-violet-600 sm:hidden">
                      {s.label}
                    </span>
                  )}
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 mx-3 mb-5 sm:mb-6 rounded-full transition-all ${
                      step > s.id ? "bg-violet-400" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Main card — two-column on desktop */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col md:flex-row">
          {/* Left panel — step info (desktop only) */}
          <div className="hidden md:flex flex-col justify-between w-64 shrink-0 bg-linear-to-br from-violet-600 to-indigo-700 p-8 text-white">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-6">
                {step === 1 && <User className="w-6 h-6" />}
                {step === 2 && <Briefcase className="w-6 h-6" />}
                {step === 3 && <Sparkles className="w-6 h-6" />}
              </div>
              <h2 className="text-xl font-bold mb-2">
                {step === 1 && "Personal Info"}
                {step === 2 && "Employment"}
                {step === 3 && "Almost done!"}
              </h2>
              <p className="text-sm text-white/70 leading-relaxed">
                {step === 1 &&
                  "Start with the employee's basic personal details."}
                {step === 2 &&
                  "Define their role, department, and joining date."}
                {step === 3 &&
                  "Add a bio to introduce them to the team and review before submitting."}
              </p>
            </div>
            <div className="space-y-2 mt-8">
              {STEPS.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center gap-2.5 text-sm transition-all ${step >= s.id ? "text-white" : "text-white/30"}`}
                >
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${step > s.id ? "bg-white/30" : step === s.id ? "bg-white/20 ring-2 ring-white/40" : "bg-white/10"}`}
                  >
                    {step > s.id ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <span className="text-[10px] font-bold">{s.id}</span>
                    )}
                  </div>
                  <span className="font-medium">{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right panel — form */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Mobile card header */}
            <div className="md:hidden px-5 py-4 bg-linear-to-r from-violet-50 to-indigo-50 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-800">
                {step === 1 && "Personal Information"}
                {step === 2 && "Employment Details"}
                {step === 3 && "Finishing Touches"}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {step === 1 && "Basic details about the new employee."}
                {step === 2 && "Role, department, and joining information."}
                {step === 3 && "A brief bio to introduce them to the team."}
              </p>
            </div>

            {/* Form body */}
            <div className="flex-1 p-5 md:p-8 space-y-6">
              {/* Step 1 */}
              {step === 1 && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="sm:col-span-2">
                      <Field label="Full Name" required>
                        <Input
                          value={form.name}
                          onChange={set("name")}
                          placeholder="e.g. Priya Sharma"
                          icon={User}
                        />
                      </Field>
                    </div>
                    <div className="sm:col-span-2">
                      <Field
                        label="Work Email"
                        required
                        hint="Login credentials will be sent to this address."
                      >
                        <Input
                          value={form.email}
                          onChange={set("email")}
                          placeholder="priya@company.com"
                          type="email"
                          icon={Mail}
                        />
                      </Field>
                    </div>
                    <Field label="Phone Number">
                      <Input
                        value={form.phone}
                        onChange={set("phone")}
                        placeholder="+91 98765 43210"
                        type="tel"
                        icon={Phone}
                      />
                    </Field>
                    <Field label="Gender">
                      <Select
                        value={form.gender}
                        onChange={set("gender")}
                        options={GENDERS}
                        placeholder="Select gender"
                      />
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="Date of Birth">
                        <Input
                          value={form.dateOfBirth}
                          onChange={set("dateOfBirth")}
                          type="date"
                          icon={Calendar}
                        />
                      </Field>
                    </div>
                  </div>
                </>
              )}

              {/* Step 2 */}
              {step === 2 && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Field
                      label="Employee ID"
                      hint="Auto-generated, you can customise."
                    >
                      <Input
                        value={form.employeeId}
                        onChange={set("employeeId")}
                        placeholder="EMP001"
                      />
                    </Field>
                    <Field label="Joining Date" required>
                      <Input
                        value={form.joiningDate}
                        onChange={set("joiningDate")}
                        type="date"
                        icon={Calendar}
                      />
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="Designation" required>
                        <Input
                          value={form.designation}
                          onChange={set("designation")}
                          placeholder="e.g. Senior Frontend Engineer"
                          icon={Briefcase}
                        />
                      </Field>
                    </div>
                    <div className="sm:col-span-2">
                      <Field label="Department" required>
                        <Select
                          value={form.department}
                          onChange={set("department")}
                          options={DEPARTMENTS.map((d) => ({
                            value: d,
                            label: d,
                          }))}
                          placeholder="Choose department"
                        />
                      </Field>
                    </div>
                    <div className="sm:col-span-2">
                      <Field label="Employment Type">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {EMPLOYMENT_TYPES.map((t) => (
                            <button
                              key={t.value}
                              onClick={() => set("employmentType")(t.value)}
                              className={`h-12 rounded-xl text-sm font-semibold border-2 transition-all ${
                                form.employmentType === t.value
                                  ? "border-violet-500 bg-violet-50 text-violet-700"
                                  : "border-gray-200 text-gray-500 hover:border-violet-200 hover:bg-violet-50/50"
                              }`}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </Field>
                    </div>
                  </div>
                </>
              )}

              {/* Step 3 */}
              {step === 3 && (
                <>
                  {/* Summary preview card */}
                  <div className="flex items-center gap-4 bg-linear-to-br from-violet-50 to-indigo-50 border border-violet-100 rounded-2xl p-5">
                    <div className="w-14 h-14 rounded-2xl bg-violet-600 flex items-center justify-center text-white font-bold text-2xl shrink-0 shadow-md shadow-violet-200">
                      {form.name.charAt(0).toUpperCase() || "?"}
                    </div>
                    <div>
                      <p className="text-base font-bold text-gray-900">
                        {form.name || "—"}
                      </p>
                      <p className="text-sm text-gray-500">
                        {form.designation || "—"} · {form.department || "—"}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {form.email || "—"}
                      </p>
                    </div>
                  </div>

                  <Field
                    label="Bio / Introduction"
                    hint="This will appear on the employee's public profile."
                  >
                    <textarea
                      value={form.bio}
                      onChange={(e) => set("bio")(e.target.value)}
                      placeholder="Write a short intro about this team member…"
                      rows={4}
                      className="w-full rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 px-4 py-3.5 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition-all resize-none shadow-sm"
                    />
                  </Field>

                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3">
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-amber-700">
                        Before you submit
                      </p>
                      <p className="text-xs text-amber-600 mt-0.5">
                        A temporary password will be generated. Share it
                        securely — the employee must change it on first login.
                      </p>
                    </div>
                  </div>
                </>
              )}

              {error && (
                <div className="flex items-center gap-2 text-sm text-rose-600 bg-rose-50 px-4 py-3 rounded-xl border border-rose-200">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}
            </div>

            {/* Footer navigation */}
            <div className="px-5 md:px-8 py-4 md:py-5 border-t border-gray-100 flex items-center justify-between bg-gray-50/50">
              <button
                onClick={() => setStep((s) => s - 1)}
                disabled={step === 1}
                className="flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Back
              </button>

              <div className="flex items-center gap-1.5">
                {STEPS.map((s) => (
                  <div
                    key={s.id}
                    className={`rounded-full transition-all ${
                      step === s.id
                        ? "w-5 h-2.5 bg-violet-600"
                        : step > s.id
                          ? "w-2.5 h-2.5 bg-violet-300"
                          : "w-2.5 h-2.5 bg-gray-200"
                    }`}
                  />
                ))}
              </div>

              {step < 3 ? (
                <button
                  onClick={() => setStep((s) => s + 1)}
                  disabled={!canProceed()}
                  className="flex items-center gap-2 h-10 px-6 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-bold text-white transition-colors shadow-sm"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex items-center gap-2 h-10 px-6 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-sm font-bold text-white transition-colors shadow-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Creating…
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" /> Create Employee
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
