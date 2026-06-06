"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckSquare,
  CalendarDays,
  UserMinus,
  Wifi,
  Clock,
  Wallet,
  Send,
  ThumbsUp,
  Award,
  Cake,
  Star,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Image as ImageIcon,
  Hash,
  X,
} from "lucide-react";
import WelcomeBanner from "./WelcomeBanner";

// ── India 2026 Public Holidays ──────────────────────────
const INDIA_HOLIDAYS_2026 = [
  { date: "2026-01-26", name: "Republic Day", type: "NATIONAL" },
  { date: "2026-03-14", name: "Holi", type: "NATIONAL" },
  { date: "2026-03-31", name: "Eid-ul-Fitr", type: "NATIONAL" },
  { date: "2026-04-03", name: "Good Friday", type: "NATIONAL" },
  { date: "2026-04-14", name: "Dr. Ambedkar Jayanti", type: "NATIONAL" },
  { date: "2026-05-01", name: "Labour Day", type: "RESTRICTED" },
  { date: "2026-06-07", name: "Eid al-Adha (Bakri Eid)", type: "NATIONAL" },
  { date: "2026-07-06", name: "Muharram", type: "NATIONAL" },
  { date: "2026-08-15", name: "Independence Day", type: "NATIONAL" },
  { date: "2026-08-16", name: "Janmashtami", type: "NATIONAL" },
  { date: "2026-10-02", name: "Gandhi Jayanti", type: "NATIONAL" },
  { date: "2026-10-20", name: "Diwali", type: "NATIONAL" },
  { date: "2026-10-21", name: "Diwali (Lakshmi Puja)", type: "NATIONAL" },
  { date: "2026-11-04", name: "Guru Nanak Jayanti", type: "NATIONAL" },
  { date: "2026-12-25", name: "Christmas Day", type: "NATIONAL" },
];

function getUpcomingHoliday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return INDIA_HOLIDAYS_2026.find((h) => new Date(h.date) >= today) ?? null;
}

function formatHolidayDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ── Types ──────────────────────────────────────────────
interface PostData {
  id: string;
  content: string;
  type: string;
  createdAt: string;
  author: {
    id: string;
    name: string | null;
    image: string | null;
    designation: string | null;
  };
}

interface BirthdayUser {
  id: string;
  name: string | null;
  image: string | null;
  designation: string | null;
  mmdd: string;
  isToday: boolean;
}

interface Joinee {
  id: string;
  name: string | null;
  image: string | null;
  designation: string | null;
  department: string | null;
  createdAt: string;
}

interface Props {
  user: {
    name: string | null;
    email: string;
    image: string | null;
    designation: string | null;
    companyId: string | null;
  };
}

// ── Avatar helper ──────────────────────────────────────
function Avatar({
  image,
  name,
  size = "8",
}: {
  image: string | null;
  name: string | null;
  size?: string;
}) {
  const initials = (name ?? "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  if (image?.startsWith("emoji:")) {
    return (
      <span
        className={`w-${size} h-${size} rounded-full bg-violet-100 flex items-center justify-center text-base`}
      >
        {image.replace("emoji:", "")}
      </span>
    );
  }
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={image}
        alt={name ?? ""}
        className={`w-${size} h-${size} rounded-full object-cover shrink-0`}
      />
    );
  }
  return (
    <span
      className={`w-${size} h-${size} rounded-full bg-violet-600 text-white flex items-center justify-center text-xs font-bold shrink-0`}
    >
      {initials}
    </span>
  );
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

// ── Quick Access Widget ───────────────────────────────
function QuickWidget({
  icon: Icon,
  title,
  children,
  color = "violet",
}: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
  color?: string;
}) {
  const colors: Record<string, string> = {
    violet: "bg-violet-50 text-violet-600",
    emerald: "bg-emerald-50 text-emerald-600",
    orange: "bg-orange-50 text-orange-600",
    blue: "bg-blue-50 text-blue-600",
    rose: "bg-rose-50 text-rose-600",
  };
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <div className="flex items-center gap-2 mb-3">
        <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${colors[color]}`}>
          <Icon className="w-3.5 h-3.5" />
        </span>
        <h3 className="text-sm font-semibold text-gray-700">{title}</h3>
      </div>
      {children}
    </div>
  );
}

// ── Holidays Dialog ────────────────────────────────────
function HolidaysDialog({ onClose }: { onClose: () => void }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col z-10">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">Public Holidays 2026</h2>
            <p className="text-xs text-gray-400 mt-0.5">India · National & Restricted Holidays</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-4 py-3 space-y-1.5">
          {INDIA_HOLIDAYS_2026.map((h) => {
            const isPast = new Date(h.date) < today;
            const isToday = new Date(h.date).toDateString() === today.toDateString();
            const d = new Date(h.date);
            return (
              <div
                key={h.date}
                className={`flex items-center gap-4 px-4 py-3.5 rounded-xl transition-colors ${
                  isToday
                    ? "bg-violet-50 border border-violet-200"
                    : isPast
                    ? "opacity-40"
                    : "hover:bg-gray-50"
                }`}
              >
                {/* Date badge */}
                <div className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 ${isToday ? "bg-violet-600 text-white" : "bg-gray-100 text-gray-700"}`}>
                  <span className="text-[10px] font-semibold uppercase leading-none">
                    {MONTHS[d.getMonth()]}
                  </span>
                  <span className="text-sm font-bold leading-tight">
                    {d.getDate()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold truncate ${isToday ? "text-violet-700" : "text-gray-800"}`}>
                    {h.name}
                  </p>
                  <p className="text-xs text-gray-400">
                    {d.toLocaleDateString("en-IN", { weekday: "long" })}
                    {isToday && " · Today"}
                  </p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                  h.type === "NATIONAL"
                    ? "bg-green-100 text-green-700"
                    : "bg-violet-100 text-violet-700"
                }`}>
                  {h.type}
                </span>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
          <p className="text-xs text-gray-400">{INDIA_HOLIDAYS_2026.length} holidays this year</p>
          <button
            onClick={onClose}
            className="text-xs font-semibold text-violet-600 hover:text-violet-700 px-4 py-2 rounded-lg hover:bg-violet-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Social Feed ────────────────────────────────────────
function SocialFeed({ user }: { user: Props["user"] }) {
  const [posts, setPosts] = useState<PostData[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"POST" | "POLL" | "PRAISE">("POST");
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);

  const fetchPosts = useCallback(async () => {
    const res = await fetch("/api/feed");
    if (res.ok) setPosts(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const submit = async () => {
    if (!content.trim()) return;
    setPosting(true);
    const res = await fetch("/api/feed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, type: tab }),
    });
    if (res.ok) {
      const newPost = await res.json();
      setPosts((p) => [newPost, ...p]);
      setContent("");
    }
    setPosting(false);
  };

  const TABS = [
    { id: "POST" as const, icon: Hash, label: "Post" },
    { id: "POLL" as const, icon: ImageIcon, label: "Poll" },
    { id: "PRAISE" as const, icon: Award, label: "Praise" },
  ];

  return (
    <div className="space-y-3">
      {/* Compose */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4">
        <div className="flex gap-1 mb-3 border-b border-gray-100 pb-2">
          {TABS.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                tab === id
                  ? "bg-violet-50 text-violet-700"
                  : "text-gray-500 hover:bg-gray-50"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>
        <div className="flex gap-3 items-start">
          <Avatar image={user.image} name={user.name} size="8" />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              tab === "POST"
                ? "Write your post here and mention your peers…"
                : tab === "POLL"
                  ? "Ask your team a question…"
                  : "Give a shoutout to a teammate 🎉"
            }
            rows={2}
            className="flex-1 text-sm text-gray-700 placeholder-gray-400 resize-none focus:outline-none"
          />
        </div>
        <div className="flex justify-end mt-2 pt-2 border-t border-gray-50">
          <button
            onClick={submit}
            disabled={!content.trim() || posting}
            className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-1.5 rounded-lg transition-colors"
          >
            {posting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            Post
          </button>
        </div>
      </div>

      {/* Posts list */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center">
          <Loader2 className="w-5 h-5 animate-spin text-violet-400 mx-auto" />
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
          <p className="text-sm text-gray-400">No posts yet. Be the first to share something!</p>
        </div>
      ) : (
        posts.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-gray-100 p-4">
            <div className="flex items-start gap-3 mb-3">
              <Avatar image={p.author.image} name={p.author.name} size="8" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">{p.author.name ?? "Unknown"}</p>
                <p className="text-xs text-gray-400">
                  {p.author.designation ?? "Employee"} · {timeAgo(p.createdAt)}
                </p>
              </div>
              {p.type === "PRAISE" && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                  🏆 Praise
                </span>
              )}
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{p.content}</p>
            <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-50">
              <button className="flex items-center gap-1 text-xs text-gray-400 hover:text-violet-600 transition-colors">
                <ThumbsUp className="w-3.5 h-3.5" /> Like
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ── Birthday Panel ─────────────────────────────────────
function BirthdayPanel() {
  const [users, setUsers] = useState<BirthdayUser[]>([]);
  const [joinees, setJoinees] = useState<Joinee[]>([]);
  const [tab, setTab] = useState<"birthdays" | "anniversaries" | "joiners">("birthdays");
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    fetch("/api/hr/birthdays").then((r) => r.json()).then(setUsers);
    fetch("/api/hr/recent-joinees").then((r) => r.json()).then(setJoinees);
  }, []);

  const todayBirthdays = users.filter((u) => u.isToday);
  const upcoming = users.filter((u) => !u.isToday);

  const VISIBLE = 4;
  const pages = Math.max(1, Math.ceil(upcoming.length / VISIBLE));
  const visibleUpcoming = upcoming.slice(idx * VISIBLE, (idx + 1) * VISIBLE);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <div className="flex border-b border-gray-100 text-xs font-semibold">
        <button
          onClick={() => setTab("birthdays")}
          className={`flex items-center gap-1.5 px-4 py-3 border-b-2 transition-colors ${tab === "birthdays" ? "border-violet-600 text-violet-700" : "border-transparent text-gray-400 hover:text-gray-600"}`}
        >
          <Cake className="w-3.5 h-3.5" /> {users.filter((u) => u.isToday).length} Birthdays
        </button>
        <button
          onClick={() => setTab("anniversaries")}
          className={`flex items-center gap-1.5 px-4 py-3 border-b-2 transition-colors ${tab === "anniversaries" ? "border-violet-600 text-violet-700" : "border-transparent text-gray-400 hover:text-gray-600"}`}
        >
          <Star className="w-3.5 h-3.5" /> 0 Work Anniversaries
        </button>
        <button
          onClick={() => setTab("joiners")}
          className={`flex items-center gap-1.5 px-4 py-3 border-b-2 transition-colors ${tab === "joiners" ? "border-violet-600 text-violet-700" : "border-transparent text-gray-400 hover:text-gray-600"}`}
        >
          <UserPlus className="w-3.5 h-3.5" /> {joinees.length} New Joinees
        </button>
      </div>

      <div className="p-4">
        {tab === "birthdays" && (
          <>
            <p className="text-xs font-semibold text-gray-500 mb-3">Birthdays today</p>
            {todayBirthdays.length === 0 ? (
              <div className="text-center py-6">
                <Cake className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                <p className="text-xs text-gray-400">No birthdays today.</p>
              </div>
            ) : (
              <div className="space-y-2 mb-4">
                {todayBirthdays.map((u) => (
                  <div key={u.id} className="flex items-center gap-2.5">
                    <Avatar image={u.image} name={u.name} size="8" />
                    <div>
                      <p className="text-xs font-semibold text-gray-800">{u.name}</p>
                      <p className="text-[11px] text-gray-400">{u.designation}</p>
                    </div>
                    <span className="ml-auto text-base">🎂</span>
                  </div>
                ))}
              </div>
            )}

            {upcoming.length > 0 && (
              <>
                <p className="text-xs font-semibold text-gray-500 mb-3 mt-4">Upcoming Birthdays</p>
                <div className="grid grid-cols-4 gap-2">
                  {visibleUpcoming.map((u) => {
                    const [mm, dd] = u.mmdd.split("-");
                    const month = MONTHS[parseInt(mm) - 1];
                    return (
                      <div
                        key={u.id}
                        className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-gray-50 transition-colors"
                      >
                        <Avatar image={u.image} name={u.name} size="10" />
                        <p className="text-[10px] font-medium text-gray-700 text-center leading-tight">
                          {u.name?.split(" ")[0]}
                        </p>
                        <p className="text-[10px] text-gray-400">{dd} {month}</p>
                      </div>
                    );
                  })}
                </div>
                {pages > 1 && (
                  <div className="flex items-center justify-end gap-1 mt-2">
                    <button
                      onClick={() => setIdx((i) => Math.max(0, i - 1))}
                      disabled={idx === 0}
                      className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 transition-colors"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setIdx((i) => Math.min(pages - 1, i + 1))}
                      disabled={idx === pages - 1}
                      className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
        {tab === "anniversaries" && (
          <div className="text-center py-8">
            <Star className="w-8 h-8 text-gray-200 mx-auto mb-2" />
            <p className="text-xs text-gray-400">No work anniversaries this month.</p>
          </div>
        )}
        {tab === "joiners" && (
          joinees.length === 0 ? (
            <div className="text-center py-8">
              <UserPlus className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-xs text-gray-400">No new joinees in the last 30 days.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {joinees.map((j) => (
                <div key={j.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors">
                  <Avatar image={j.image} name={j.name} size="9" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{j.name ?? "—"}</p>
                    <p className="text-[11px] text-gray-400 truncate">{j.designation ?? j.department ?? "Employee"}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-50 text-violet-600">New</span>
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      {new Date(j.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}

// ── Main Dashboard ─────────────────────────────────────
export default function HRDashboard({ user }: Props) {
  const [showHolidaysDialog, setShowHolidaysDialog] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const timeStr = currentTime.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  const dateStr = currentTime.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const nextHoliday = getUpcomingHoliday();

  return (
    <div className="flex-1 overflow-auto bg-gray-50 pb-20 md:pb-0">
      {showHolidaysDialog && <HolidaysDialog onClose={() => setShowHolidaysDialog(false)} />}

      {/* Welcome Banner */}
      <WelcomeBanner
        name={user.name?.split(" ")[0] ?? "there"}
        designation={user.designation ?? "HR Administrator"}
      />

      {/* Main content */}
      <div className="flex flex-col lg:flex-row gap-5 p-4 lg:p-5">
        {/* Left column — Quick Access */}
        <div className="flex flex-col gap-4 w-full lg:w-72 lg:shrink-0">

          {/* Inbox */}
          <QuickWidget icon={CheckSquare} title="Inbox" color="violet">
            <div className="flex items-start gap-3">
              <span className="text-3xl font-bold text-violet-600">0</span>
              <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                Tasks waiting for your approval.
              </p>
            </div>
          </QuickWidget>

          {/* On Leave Today */}
          <QuickWidget icon={UserMinus} title="On Leave Today" color="orange">
            <div className="flex items-center gap-3 py-1">
              <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                <UserMinus className="w-4 h-4 text-orange-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-700">Everyone is working today!</p>
                <p className="text-xs text-gray-400">No one is on leave today.</p>
              </div>
            </div>
          </QuickWidget>

          {/* Working Remotely */}
          <QuickWidget icon={Wifi} title="Working Remotely" color="blue">
            <div className="flex items-center gap-3 py-1">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                <Wifi className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-700">Everyone is at office!</p>
                <p className="text-xs text-gray-400">No one is working remotely.</p>
              </div>
            </div>
          </QuickWidget>

          {/* Time Today */}
          <QuickWidget icon={Clock} title="Time Today" color="emerald">
            <div>
              <p className="text-xs text-gray-400 mb-0.5">{dateStr}</p>
              <p className="text-2xl font-bold text-gray-900 tabular-nums">{timeStr}</p>
              <p className="text-xs text-gray-400 mt-1">Your attendance is being tracked.</p>
            </div>
          </QuickWidget>

          {/* Leave Balances */}
          <QuickWidget icon={Wallet} title="Leave Balances" color="rose">
            <div className="flex items-center gap-4 py-1">
              {[
                { label: "Annual", days: 0 },
                { label: "Sick", days: 0 },
                { label: "Casual", days: 0 },
              ].map(({ label, days }) => (
                <div key={label} className="flex flex-col items-center">
                  <div className="relative w-10 h-10">
                    <svg viewBox="0 0 36 36" className="w-10 h-10 -rotate-90">
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#e5e7eb" strokeWidth="3" />
                      <circle
                        cx="18" cy="18" r="14" fill="none" stroke="#7c3aed" strokeWidth="3"
                        strokeDasharray={`${(days / 10) * 88} 88`} strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-gray-500">
                      —
                    </span>
                  </div>
                  <span className="text-[10px] text-gray-400 mt-0.5">{label}</span>
                </div>
              ))}
              <div className="ml-auto space-y-1">
                <button className="block text-xs text-violet-600 hover:underline font-medium">Request Leave</button>
                <button className="block text-xs text-gray-400 hover:underline">View All</button>
              </div>
            </div>
          </QuickWidget>

          {/* Holidays */}
          <QuickWidget icon={CalendarDays} title="Holidays" color="violet">
            {nextHoliday ? (
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] text-gray-400 mb-1">Next holiday</p>
                  <p className="text-sm font-semibold text-gray-800">{nextHoliday.name}</p>
                  <p className="text-xs text-gray-400">{formatHolidayDate(nextHoliday.date)}</p>
                  <span className={`inline-block mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    nextHoliday.type === "NATIONAL"
                      ? "bg-green-100 text-green-700"
                      : "bg-violet-100 text-violet-700"
                  }`}>
                    {nextHoliday.type === "NATIONAL" ? "NATIONAL HOLIDAY" : "RESTRICTED HOLIDAY"}
                  </span>
                </div>
                <button
                  onClick={() => setShowHolidaysDialog(true)}
                  className="text-xs text-violet-600 hover:underline font-medium shrink-0 mt-1"
                >
                  View All
                </button>
              </div>
            ) : (
              <div className="text-center py-4">
                <CalendarDays className="w-7 h-7 text-gray-200 mx-auto mb-2" />
                <p className="text-xs text-gray-400">No upcoming holidays.</p>
                <button
                  onClick={() => setShowHolidaysDialog(true)}
                  className="text-xs text-violet-600 hover:underline font-medium mt-1"
                >
                  View All
                </button>
              </div>
            )}
          </QuickWidget>
        </div>

        {/* Right column — Feed + Birthdays */}
        <div className="flex-1 min-w-0 space-y-4 w-full">
          <BirthdayPanel />
          <SocialFeed user={user} />
        </div>
      </div>
    </div>
  );
}

