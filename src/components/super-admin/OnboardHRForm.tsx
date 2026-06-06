"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  User,
  Mail,
  Phone,
  Globe,
  MapPin,
  ChevronRight,
  ChevronLeft,
  Check,
  Loader2,
  Search,
} from "lucide-react";

const INDUSTRIES = [
  "Technology",
  "Healthcare",
  "Finance",
  "Education",
  "Retail",
  "Manufacturing",
  "Real Estate",
  "Consulting",
  "Media",
  "Other",
];

const COMPANY_SIZES = [
  { value: "1-10", label: "1–10" },
  { value: "11-50", label: "11–50" },
  { value: "51-200", label: "51–200" },
  { value: "201-1000", label: "201–1000" },
  { value: "1000+", label: "1000+" },
];

type Step = 1 | 2;

interface FormData {
  companyName: string;
  companyWebsite: string;
  companyIndustry: string;
  companySize: string;
  companyAddress: string;
  companyCity: string;
  companyCountry: string;
  companyDescription: string;
  hrName: string;
  hrEmail: string;
  hrPhone: string;
  hrDesignation: string;
}

const INITIAL: FormData = {
  companyName: "",
  companyWebsite: "",
  companyIndustry: "",
  companySize: "",
  companyAddress: "",
  companyCity: "",
  companyCountry: "India",
  companyDescription: "",
  hrName: "",
  hrEmail: "",
  hrPhone: "",
  hrDesignation: "HR Administrator",
};

interface NominatimResult {
  place_id: number;
  display_name: string;
  address: {
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state?: string;
    country?: string;
  };
}

function CitySearch({
  value,
  onSelect,
}: {
  value: string;
  onSelect: (city: string) => void;
}) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync if parent changes
  useEffect(() => {
    setQuery(value);
  }, [value]);

  // Close on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const search = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)},india&countrycodes=in&addressdetails=1&format=json&limit=7`,
        { headers: { "Accept-Language": "en" } },
      );
      const data: NominatimResult[] = await res.json();
      setResults(data);
      setOpen(data.length > 0);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setQuery(q);
    onSelect(q); // keep form in sync as user types
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(q), 250);
  }

  function handleSelect(result: NominatimResult) {
    const city =
      result.address.city ||
      result.address.town ||
      result.address.village ||
      result.address.county ||
      result.address.state ||
      result.display_name.split(",")[0];
    setQuery(city);
    onSelect(city);
    setOpen(false);
    setResults([]);
  }

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-xs font-medium text-gray-700 mb-1.5">
        City
      </label>
      <div className="relative">
        <MapPin
          size={14}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
        />
        <input
          type="text"
          value={query}
          onChange={handleChange}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search city…"
          autoComplete="off"
          className="w-full rounded-lg border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all h-10 pl-9 pr-8"
        />
        {searching && (
          <Loader2
            size={13}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 animate-spin"
          />
        )}
        {!searching && query.length >= 2 && (
          <Search
            size={13}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300"
          />
        )}
      </div>

      {open && results.length > 0 && (
        <ul className="absolute z-50 top-full mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden max-h-52 overflow-y-auto">
          {results.map((r) => {
            const city =
              r.address.city ||
              r.address.town ||
              r.address.village ||
              r.address.county ||
              r.address.state ||
              r.display_name.split(",")[0];
            const sub = [r.address.state, r.address.country]
              .filter(Boolean)
              .join(", ");
            return (
              <li key={r.place_id}>
                <button
                  type="button"
                  onClick={() => handleSelect(r)}
                  className="w-full flex items-start gap-3 px-4 py-2.5 hover:bg-indigo-50 transition-colors text-left"
                >
                  <MapPin
                    size={13}
                    className="text-indigo-400 mt-0.5 shrink-0"
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{city}</p>
                    {sub && <p className="text-xs text-gray-400">{sub}</p>}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Field({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  required,
  icon: Icon,
}: {
  label: string;
  name: keyof FormData;
  value: string;
  onChange: (name: keyof FormData, v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  icon?: React.ElementType;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-700 mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
        )}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
          placeholder={placeholder}
          required={required}
          className={`
            w-full rounded-lg border border-gray-200 bg-white text-sm text-gray-900
            placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
            transition-all h-10
            ${Icon ? "pl-9 pr-3" : "px-3"}
          `}
        />
      </div>
    </div>
  );
}

export default function OnboardHRForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormData>(INITIAL);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  function set(name: keyof FormData, value: string) {
    setForm((f) => ({ ...f, [name]: value }));
  }

  function validateStep1() {
    return form.companyName.trim().length > 1;
  }

  function validateStep2() {
    return (
      form.hrName.trim().length > 1 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.hrEmail)
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateStep2()) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/super-admin/onboard-hr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to onboard HR");

      setSuccess(true);
      setTimeout(() => router.push("/super-admin"), 2500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center animate-in fade-in duration-500">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
          <Check size={28} className="text-green-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          HR Onboarded Successfully!
        </h2>
        <p className="text-gray-500 text-sm">
          A welcome email with login credentials has been sent to{" "}
          <strong>{form.hrEmail}</strong>.
        </p>
        <p className="text-xs text-gray-400 mt-4">Redirecting to dashboard…</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-gray-100 overflow-hidden"
    >
      {/* Step indicator */}
      <div className="flex border-b border-gray-100">
        {(["Company Details", "HR Admin"] as const).map((label, i) => {
          const s = (i + 1) as Step;
          const active = step === s;
          const done = step > s;
          return (
            <button
              key={i}
              type="button"
              onClick={() => done && setStep(s)}
              className={`
                flex-1 flex items-center justify-center gap-2 py-4 text-sm font-medium transition-colors
                ${active ? "bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600" : "text-gray-400"}
                ${done ? "cursor-pointer hover:bg-gray-50" : "cursor-default"}
              `}
            >
              <span
                className={`
                w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold
                ${active ? "bg-indigo-600 text-white" : done ? "bg-green-500 text-white" : "bg-gray-200 text-gray-500"}
              `}
              >
                {done ? <Check size={10} /> : s}
              </span>
              {label}
            </button>
          );
        })}
      </div>

      <div className="p-8">
        {/* Step 1 — Company */}
        {step === 1 && (
          <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center">
                <Building2 size={16} className="text-indigo-600" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  Company Information
                </h2>
                <p className="text-xs text-gray-400">
                  Basic details about the organisation
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Field
                  label="Company Name"
                  name="companyName"
                  value={form.companyName}
                  onChange={set}
                  placeholder="Acme Corp"
                  required
                  icon={Building2}
                />
              </div>
              <Field
                label="Website"
                name="companyWebsite"
                value={form.companyWebsite}
                onChange={set}
                placeholder="https://acme.com"
                icon={Globe}
              />
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Industry
                </label>
                <select
                  value={form.companyIndustry}
                  onChange={(e) => set("companyIndustry", e.target.value)}
                  className="w-full h-10 rounded-lg border border-gray-200 bg-white text-sm text-gray-900 px-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Select industry</option>
                  {INDUSTRIES.map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Company Size
                </label>
                <div className="flex gap-2 flex-wrap">
                  {COMPANY_SIZES.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => set("companySize", s.value)}
                      className={`
                        px-4 py-2 rounded-lg text-sm font-medium border transition-all
                        ${
                          form.companySize === s.value
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                            : "border-gray-200 text-gray-600 hover:border-gray-300"
                        }
                      `}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <CitySearch
                value={form.companyCity}
                onSelect={(city) => set("companyCity", city)}
              />
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Country
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value="India"
                    readOnly
                    className="w-full h-10 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500 px-3 cursor-not-allowed"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-base">
                    🇮🇳
                  </span>
                </div>
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.companyDescription}
                  onChange={(e) => set("companyDescription", e.target.value)}
                  placeholder="Short description of the company…"
                  className="w-full rounded-lg border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all px-3 py-2.5 resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 2 — HR Admin */}
        {step === 2 && (
          <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center">
                <User size={16} className="text-indigo-600" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  HR Administrator
                </h2>
                <p className="text-xs text-gray-400">
                  Account details for <strong>{form.companyName}</strong>
                </p>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <Field
                label="Full Name"
                name="hrName"
                value={form.hrName}
                onChange={set}
                placeholder="Priya Sharma"
                required
                icon={User}
              />
              <Field
                label="Email Address"
                name="hrEmail"
                value={form.hrEmail}
                onChange={set}
                placeholder="priya@acme.com"
                type="email"
                required
                icon={Mail}
              />
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Phone
                </label>
                <div className="flex rounded-lg border border-gray-200 overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-transparent bg-white h-10">
                  <span className="flex items-center gap-1.5 px-3 bg-gray-50 border-r border-gray-200 text-sm text-gray-500 shrink-0">
                    🇮🇳 +91
                  </span>
                  <input
                    type="tel"
                    value={form.hrPhone.replace(/^\+91\s?/, "")}
                    onChange={(e) => {
                      const digits = e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 10);
                      set("hrPhone", digits ? `+91 ${digits}` : "");
                    }}
                    placeholder="98765 43210"
                    maxLength={10}
                    className="flex-1 px-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none bg-transparent"
                  />
                </div>
              </div>
              <Field
                label="Designation"
                name="hrDesignation"
                value={form.hrDesignation}
                onChange={set}
                placeholder="HR Manager"
              />
            </div>

            <div className="bg-indigo-50 rounded-xl px-5 py-4 mt-2">
              <p className="text-xs font-semibold text-indigo-700 mb-1">
                What happens next?
              </p>
              <ul className="text-xs text-indigo-600 space-y-1 list-disc list-inside">
                <li>A secure temporary password is generated</li>
                <li>An account is created with HR Admin role</li>
                <li>
                  A beautiful welcome email is sent to{" "}
                  {form.hrEmail || "the HR admin"}
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-8 py-5 border-t border-gray-100 bg-gray-50/50">
        {step === 2 ? (
          <button
            type="button"
            onClick={() => setStep(1)}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 font-medium transition-colors"
          >
            <ChevronLeft size={15} /> Back
          </button>
        ) : (
          <div />
        )}

        {step === 1 ? (
          <button
            type="button"
            onClick={() => validateStep1() && setStep(2)}
            disabled={!validateStep1()}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium px-6 py-2.5 rounded-lg transition-colors"
          >
            Continue <ChevronRight size={15} />
          </button>
        ) : (
          <button
            type="submit"
            disabled={loading || !validateStep2()}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium px-6 py-2.5 rounded-lg transition-colors"
          >
            {loading ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Onboarding…
              </>
            ) : (
              <>
                <Check size={15} /> Onboard & Send Email
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );
}
