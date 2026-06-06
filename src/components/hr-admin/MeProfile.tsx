"use client";

import { useState, useRef } from "react";
import {
  Mail, Phone, Briefcase, Building2, Calendar, MapPin,
  Edit3, Save, X, Camera, Globe, Users, Award,
  Clock, CheckCircle, Shield, ChevronRight, Copy, Check,
  TrendingUp, Cake,
} from "lucide-react";

interface Profile {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  designation: string | null;
  department: string | null;
  dateOfBirth: string | null;
  bio: string | null;
  image: string | null;
  role: string;
  status: string;
  createdAt: string;
  lastLoginAt: string | null;
  company: {
    name: string;
    industry: string | null;
    size: string | null;
    city: string | null;
    country: string | null;
    website: string | null;
  } | null;
}

type Tab = "overview" | "personal" | "work" | "organisation";

// ── Helpers ───────────────────────────────────────────────────────────────────

function initials(name: string | null, email: string) {
  const src = name ?? email;
  return src.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
}

function tenureString(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  const totalDays = Math.floor(ms / 86_400_000);
  const years = Math.floor(totalDays / 365);
  const months = Math.floor((totalDays % 365) / 30);
  if (years > 0) return `${years}y ${months}m`;
  if (months > 0) return `${months} month${months > 1 ? "s" : ""}`;
  return `${totalDays} day${totalDays !== 1 ? "s" : ""}`;
}

function fmtDate(iso: string | null | undefined, opts?: Intl.DateTimeFormatOptions) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", opts ?? { day: "numeric", month: "short", year: "numeric" });
}

function employeeCode(id: string) {
  return `EMP-${id.replace(/-/g, "").slice(-6).toUpperCase()}`;
}

function roleLabel(role: string) {
  return role.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusColor(status: string) {
  if (status === "ACTIVE") return "bg-emerald-100 text-emerald-700";
  if (status === "PAUSED") return "bg-amber-100 text-amber-700";
  return "bg-gray-100 text-gray-500";
}

// ── Avatar ────────────────────────────────────────────────────────────────────

function AvatarRing({
  image, name, email, size, editable, onUpload,
}: {
  image: string | null; name: string | null; email: string; size: number;
  editable?: boolean; onUpload?: (url: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const sz = `w-${size} h-${size}`;

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !onUpload) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/user/upload-avatar", { method: "POST", body: fd });
    if (res.ok) {
      const data = await res.json();
      onUpload(data.image);
    }
    setUploading(false);
  }

  const inner = image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt={name ?? "avatar"} className={`${sz} rounded-full object-cover`} />
  ) : (
    <span className={`${sz} rounded-full bg-violet-600 text-white flex items-center justify-center font-bold text-2xl`}>
      {initials(name, email)}
    </span>
  );

  if (!editable) return <>{inner}</>;

  return (
    <div className="relative group cursor-pointer" onClick={() => fileRef.current?.click()}>
      {inner}
      <div className={`absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity ${uploading ? "opacity-100" : ""}`}>
        {uploading ? (
          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <Camera className="w-6 h-6 text-white" />
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
    </div>
  );
}

// ── Info Row (read-only) ──────────────────────────────────────────────────────

function InfoRow({ icon: Icon, label, value, copyable }: {
  icon: React.ElementType; label: string; value: string | null | undefined; copyable?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;

  function copy() {
    navigator.clipboard.writeText(value!);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0 group">
      <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center shrink-0 mt-0.5">
        <Icon className="w-3.5 h-3.5 text-gray-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
        <p className="text-sm font-medium text-gray-800 break-all">{value}</p>
      </div>
      {copyable && (
        <button onClick={copy} className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-gray-100 transition-all shrink-0 mt-0.5">
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
        </button>
      )}
    </div>
  );
}

// ── Stat Card ─────────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ElementType; label: string; value: string; color: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-3">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-xl font-bold text-gray-900 leading-tight">{value}</p>
        <p className="text-xs text-gray-400 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

// ── Edit Field ────────────────────────────────────────────────────────────────

function EditField({ label, value, onChange, type = "text", placeholder, textarea }: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; textarea?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">{label}</label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className="w-full rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition-all resize-none"
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-11 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 px-4 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition-all"
        />
      )}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function MeProfile({ profile: initial }: { profile: Profile }) {
  const [profile, setProfile] = useState(initial);
  const [tab, setTab] = useState<Tab>("overview");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Draft for edit mode
  const [draft, setDraft] = useState({
    name: initial.name ?? "",
    phone: initial.phone ?? "",
    dateOfBirth: initial.dateOfBirth ?? "",
    bio: initial.bio ?? "",
  });

  function startEdit() {
    setDraft({ name: profile.name ?? "", phone: profile.phone ?? "", dateOfBirth: profile.dateOfBirth ?? "", bio: profile.bio ?? "" });
    setEditing(true);
    setSaveError(null);
  }

  function cancelEdit() {
    setEditing(false);
    setSaveError(null);
  }

  async function saveEdit() {
    if (!draft.name.trim()) { setSaveError("Name is required"); return; }
    setSaving(true);
    setSaveError(null);
    const res = await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    setSaving(false);
    if (res.ok) {
      setProfile((p) => ({ ...p, name: draft.name.trim(), phone: draft.phone || null, dateOfBirth: draft.dateOfBirth || null, bio: draft.bio || null }));
      setEditing(false);
    } else {
      const data = await res.json();
      setSaveError(data.error ?? "Failed to save");
    }
  }

  const TABS: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "personal", label: "Personal" },
    { id: "work", label: "Work" },
    { id: "organisation", label: "Organisation" },
  ];

  const joiningDate = profile.createdAt;
  const tenure = tenureString(joiningDate);
  const empCode = employeeCode(profile.id);

  return (
    <div className="min-h-full bg-gray-50">

      {/* ── Cover + Avatar ─────────────────────────────────────────── */}
      <div className="relative">
        {/* Cover banner */}
        <div
          className="h-44 w-full relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 40%, #0f3460 70%, #533483 100%)",
          }}
        >
          {/* Subtle grid pattern overlay */}
          <div className="absolute inset-0 opacity-10"
            style={{ backgroundImage: "radial-gradient(circle at 2px 2px, white 1px, transparent 0)", backgroundSize: "28px 28px" }}
          />
          {/* Glow orbs */}
          <div className="absolute top-4 right-20 w-40 h-40 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 w-60 h-32 rounded-full bg-indigo-500/15 blur-2xl" />
        </div>

        {/* Avatar + identity row */}
        <div className="px-6 md:px-10 pb-0">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-14 relative z-10">
            {/* Avatar with ring */}
            <div className="w-28 h-28 rounded-2xl ring-4 ring-white shadow-xl bg-white shrink-0 overflow-hidden">
              <AvatarRing
                image={profile.image}
                name={profile.name}
                email={profile.email}
                size={28}
                editable
                onUpload={(url) => setProfile((p) => ({ ...p, image: url }))}
              />
            </div>

            {/* Name + meta */}
            <div className="flex-1 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 leading-tight">
                    {profile.name ?? "—"}
                  </h1>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {profile.designation ?? "HR Administrator"}
                    {profile.department && <span className="text-gray-300 mx-1.5">·</span>}
                    {profile.department && <span className="text-violet-600 font-medium">{profile.department}</span>}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${statusColor(profile.status)}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${profile.status === "ACTIVE" ? "bg-emerald-500" : "bg-amber-400"}`} />
                      {profile.status}
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700">
                      {roleLabel(profile.role)}
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      {empCode}
                    </span>
                  </div>
                </div>

                {/* Edit button */}
                <div className="flex items-center gap-2 shrink-0">
                  {editing ? (
                    <>
                      <button
                        onClick={cancelEdit}
                        className="flex items-center gap-1.5 h-9 px-4 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" /> Cancel
                      </button>
                      <button
                        onClick={saveEdit}
                        disabled={saving}
                        className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-sm font-semibold text-white transition-colors"
                      >
                        {saving ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        Save
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={startEdit}
                      className="flex items-center gap-1.5 h-9 px-4 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Profile
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Save error */}
          {saveError && (
            <p className="text-xs text-rose-600 bg-rose-50 px-4 py-2.5 rounded-xl border border-rose-200 mb-3">
              {saveError}
            </p>
          )}
        </div>
      </div>

      {/* ── Tabs ──────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-20 bg-gray-50 border-b border-gray-200 px-6 md:px-10 mt-2">
        <div className="flex gap-0">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => { setTab(id); if (editing) cancelEdit(); }}
              className={`relative px-4 py-3.5 text-sm font-semibold transition-colors ${tab === id ? "text-violet-700" : "text-gray-500 hover:text-gray-800"}`}
            >
              {label}
              {tab === id && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 rounded-full" />}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tab Content ───────────────────────────────────────────── */}
      <div className="px-6 md:px-10 py-6">

        {/* ── OVERVIEW ─────────────────────────────────────────────── */}
        {tab === "overview" && (
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Left col */}
            <div className="flex flex-col gap-5 w-full lg:w-72 shrink-0">
              {/* Contact card */}
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Contact</h3>
                <InfoRow icon={Mail} label="Email" value={profile.email} copyable />
                <InfoRow icon={Phone} label="Phone" value={profile.phone} copyable />
                <InfoRow icon={Cake} label="Date of Birth" value={fmtDate(profile.dateOfBirth)} />
                <InfoRow icon={Calendar} label="Joined" value={fmtDate(joiningDate, { day: "numeric", month: "long", year: "numeric" })} />
                {profile.lastLoginAt && (
                  <InfoRow icon={Clock} label="Last Active" value={fmtDate(profile.lastLoginAt, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} />
                )}
              </div>

              {/* Company card */}
              {profile.company && (
                <div className="bg-white rounded-2xl border border-gray-100 p-5">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Company</h3>
                  <InfoRow icon={Building2} label="Name" value={profile.company.name} />
                  <InfoRow icon={Briefcase} label="Industry" value={profile.company.industry} />
                  <InfoRow icon={Users} label="Size" value={profile.company.size} />
                  <InfoRow icon={MapPin} label="Location" value={[profile.company.city, profile.company.country].filter(Boolean).join(", ") || null} />
                  <InfoRow icon={Globe} label="Website" value={profile.company.website} />
                </div>
              )}
            </div>

            {/* Right col */}
            <div className="flex-1 flex flex-col gap-5">
              {/* Stats row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard icon={TrendingUp} label="Tenure" value={tenure} color="bg-violet-50 text-violet-600" />
                <StatCard icon={Briefcase} label="Department" value={profile.department ?? "—"} color="bg-indigo-50 text-indigo-600" />
                <StatCard icon={Shield} label="Role" value={roleLabel(profile.role)} color="bg-emerald-50 text-emerald-600" />
                <StatCard icon={CheckCircle} label="Status" value={profile.status} color="bg-amber-50 text-amber-600" />
              </div>

              {/* About / Bio */}
              <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h3 className="text-sm font-bold text-gray-900 mb-3">About</h3>
                {profile.bio ? (
                  <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{profile.bio}</p>
                ) : (
                  <div className="flex flex-col items-center py-6 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center mb-3">
                      <Edit3 className="w-5 h-5 text-gray-300" />
                    </div>
                    <p className="text-sm text-gray-400">No bio added yet.</p>
                    <button onClick={() => { setTab("personal"); startEdit(); }} className="text-xs text-violet-600 font-semibold mt-2 hover:underline">
                      Add a bio
                    </button>
                  </div>
                )}
              </div>

              {/* Work summary */}
              <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h3 className="text-sm font-bold text-gray-900 mb-4">Work Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
                  <WorkRow label="Employee ID" value={empCode} />
                  <WorkRow label="Designation" value={profile.designation} />
                  <WorkRow label="Department" value={profile.department} />
                  <WorkRow label="Joining Date" value={fmtDate(joiningDate, { day: "numeric", month: "long", year: "numeric" })} />
                  <WorkRow label="Employment Type" value="Full-time" />
                  <WorkRow label="Work Location" value="On-site" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── PERSONAL ─────────────────────────────────────────────── */}
        {tab === "personal" && (
          <div className="max-w-2xl">
            <div className="bg-white rounded-2xl border border-gray-100">
              <div className="px-6 py-5 border-b border-gray-50 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-gray-900">Personal Information</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Your personal details. Email cannot be changed.</p>
                </div>
                {!editing && (
                  <button onClick={startEdit} className="flex items-center gap-1.5 text-sm font-semibold text-violet-600 hover:text-violet-700 transition-colors">
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                )}
              </div>

              <div className="p-6">
                {editing ? (
                  <div className="space-y-5">
                    <EditField label="Full Name" value={draft.name} onChange={(v) => setDraft((d) => ({ ...d, name: v }))} placeholder="Your full name" />
                    <EditField label="Phone Number" value={draft.phone} onChange={(v) => setDraft((d) => ({ ...d, phone: v }))} placeholder="+91 98765 43210" type="tel" />
                    <EditField label="Date of Birth" value={draft.dateOfBirth} onChange={(v) => setDraft((d) => ({ ...d, dateOfBirth: v }))} type="date" />
                    <EditField label="Bio / Introduction" value={draft.bio} onChange={(v) => setDraft((d) => ({ ...d, bio: v }))} placeholder="Write a short intro about yourself…" textarea />

                    {saveError && <p className="text-xs text-rose-600">{saveError}</p>}

                    <div className="flex gap-3 pt-2">
                      <button onClick={cancelEdit} className="flex items-center gap-1.5 h-10 px-5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
                        <X className="w-3.5 h-3.5" /> Cancel
                      </button>
                      <button onClick={saveEdit} disabled={saving} className="flex items-center gap-1.5 h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-sm font-semibold text-white transition-colors">
                        {saving ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-50">
                    <PersonalRow label="Full Name" value={profile.name} />
                    <PersonalRow label="Email Address" value={profile.email} locked />
                    <PersonalRow label="Phone Number" value={profile.phone} />
                    <PersonalRow label="Date of Birth" value={fmtDate(profile.dateOfBirth)} />
                    <PersonalRow label="Bio" value={profile.bio} multiline />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── WORK ─────────────────────────────────────────────────── */}
        {tab === "work" && (
          <div className="max-w-2xl">
            <div className="bg-white rounded-2xl border border-gray-100">
              <div className="px-6 py-5 border-b border-gray-50">
                <h3 className="text-base font-bold text-gray-900">Work Information</h3>
                <p className="text-xs text-gray-400 mt-0.5">Managed by your HR team.</p>
              </div>
              <div className="p-6 divide-y divide-gray-50">
                <PersonalRow label="Employee ID" value={empCode} mono />
                <PersonalRow label="Designation" value={profile.designation} />
                <PersonalRow label="Department" value={profile.department} />
                <PersonalRow label="Role / Access" value={roleLabel(profile.role)} />
                <PersonalRow label="Employment Type" value="Full-time" />
                <PersonalRow label="Date of Joining" value={fmtDate(joiningDate, { day: "numeric", month: "long", year: "numeric" })} />
                <PersonalRow label="Tenure" value={tenure} />
                <PersonalRow label="Status" value={profile.status} />
                <PersonalRow label="Last Active" value={profile.lastLoginAt ? fmtDate(profile.lastLoginAt, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : null} />
              </div>
            </div>

            {/* Permissions card */}
            <div className="bg-white rounded-2xl border border-gray-100 mt-5">
              <div className="px-6 py-5 border-b border-gray-50">
                <h3 className="text-base font-bold text-gray-900">Access & Permissions</h3>
              </div>
              <div className="p-6 space-y-3">
                {[
                  { label: "Manage Employees", desc: "Add, edit, and deactivate employee profiles" },
                  { label: "View Payroll", desc: "Access salary and payroll information" },
                  { label: "Approve Leaves", desc: "Review and approve leave requests" },
                  { label: "Onboard Joiners", desc: "Create accounts for new employees" },
                ].map((p) => (
                  <div key={p.label} className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{p.label}</p>
                      <p className="text-xs text-gray-400">{p.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── ORGANISATION ─────────────────────────────────────────── */}
        {tab === "organisation" && (
          <div className="max-w-2xl flex flex-col gap-5">
            {profile.company ? (
              <>
                <div className="bg-white rounded-2xl border border-gray-100">
                  <div className="px-6 py-5 border-b border-gray-50">
                    <h3 className="text-base font-bold text-gray-900">Company Details</h3>
                  </div>
                  <div className="p-6 divide-y divide-gray-50">
                    <PersonalRow label="Company Name" value={profile.company.name} />
                    <PersonalRow label="Industry" value={profile.company.industry} />
                    <PersonalRow label="Company Size" value={profile.company.size} />
                    <PersonalRow label="City" value={profile.company.city} />
                    <PersonalRow label="Country" value={profile.company.country} />
                    <PersonalRow label="Website" value={profile.company.website} />
                  </div>
                </div>

                {/* Org chart placeholder */}
                <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-violet-50 flex items-center justify-center mx-auto mb-3">
                    <Award className="w-5 h-5 text-violet-400" />
                  </div>
                  <p className="text-sm font-semibold text-gray-700">Org Chart</p>
                  <p className="text-xs text-gray-400 mt-1">Coming soon — your team hierarchy view.</p>
                </div>
              </>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
                <Building2 className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                <p className="text-sm text-gray-400">No company information linked to your account.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function WorkRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="py-3 border-b border-gray-50 last:border-0">
      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">{label}</p>
      <p className="text-sm font-semibold text-gray-800">{value ?? "—"}</p>
    </div>
  );
}

function PersonalRow({ label, value, locked, mono, multiline }: {
  label: string; value: string | null | undefined; locked?: boolean; mono?: boolean; multiline?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <p className="text-xs font-semibold text-gray-400 w-36 shrink-0 mt-0.5">{label}</p>
      <div className="flex-1 flex items-start justify-between gap-2 min-w-0">
        <p className={`text-sm text-gray-800 ${mono ? "font-mono" : "font-medium"} ${multiline ? "whitespace-pre-wrap leading-relaxed" : "truncate"}`}>
          {value ?? <span className="text-gray-300">—</span>}
        </p>
        {locked && (
          <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-400 flex items-center gap-1">
            <Shield className="w-2.5 h-2.5" /> locked
          </span>
        )}
        {!locked && value && (
          <ChevronRight className="w-4 h-4 text-gray-200 shrink-0 mt-0.5" />
        )}
      </div>
    </div>
  );
}
