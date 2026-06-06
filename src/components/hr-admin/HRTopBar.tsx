"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  Bell,
  ChevronDown,
  LogOut,
  User,
  Loader2,
  X,
} from "lucide-react";
import { signOut } from "next-auth/react";

interface Props {
  companyName: string;
  userName: string | null;
  userEmail: string;
  userImage: string | null;
  userRole: string;
}

interface SearchUser {
  id: string;
  name: string | null;
  email: string;
  designation: string | null;
  department: string | null;
  image: string | null;
  role: string;
}

function Avatar({
  image,
  name,
  size = 8,
}: {
  image: string | null;
  name: string | null;
  size?: number;
}) {
  const initials = (name ?? "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const sizeClass = `w-${size} h-${size}`;

  if (image?.startsWith("emoji:")) {
    return (
      <span
        className={`${sizeClass} rounded-full bg-violet-100 flex items-center justify-center text-lg`}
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
        alt={name ?? "User"}
        className={`${sizeClass} rounded-full object-cover`}
      />
    );
  }
  return (
    <span
      className={`${sizeClass} rounded-full bg-violet-600 text-white flex items-center justify-center text-xs font-bold`}
    >
      {initials}
    </span>
  );
}

function roleTag(role: string) {
  if (role === "ADMIN") return "HR Admin";
  if (role === "USER") return "Employee";
  return role;
}

export default function HRTopBar({
  companyName,
  userName,
  userEmail,
  userImage,
  userRole,
}: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchUser[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const dropRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Debounced search
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setSearchOpen(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/hr/search?q=${encodeURIComponent(query.trim())}`,
        );
        if (res.ok) {
          const data: SearchUser[] = await res.json();
          setResults(data);
          setSearchOpen(true);
        }
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Close search dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function clearSearch() {
    setQuery("");
    setResults([]);
    setSearchOpen(false);
    inputRef.current?.focus();
  }

  return (
    <header className="h-14 bg-[#1a1a2e] flex items-center px-3 md:px-5 gap-3 md:gap-4 shrink-0 z-30">
      {/* Logo + Company */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <div className="w-7 h-7 rounded-lg bg-violet-500 flex items-center justify-center shrink-0">
          <span className="text-white text-xs font-black">K</span>
        </div>
        <span className="text-white font-bold text-sm tracking-wide truncate max-w-24 sm:max-w-37.5">
          {companyName}
        </span>
      </div>

      {/* Search bar */}
      <div ref={searchRef} className="flex-1 max-w-xl relative hidden sm:block">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/40 z-10 pointer-events-none" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setSearchOpen(true)}
          onKeyDown={(e) => e.key === "Escape" && clearSearch()}
          placeholder="Search employees by name, role, department…"
          className="w-full h-8 bg-white/10 text-white placeholder-white/40 text-xs rounded-lg pl-8 pr-8 focus:outline-none focus:bg-white/15 focus:ring-1 focus:ring-violet-400 transition-all"
        />

        {/* Right icon: spinner / clear / kbd */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
          {searching ? (
            <Loader2 className="w-3.5 h-3.5 text-white/40 animate-spin" />
          ) : query ? (
            <button
              onClick={clearSearch}
              className="text-white/40 hover:text-white/70 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="text-[9px] text-white/30 font-mono hidden lg:block">
              ⌘K
            </kbd>
          )}
        </div>

        {/* Search dropdown */}
        {searchOpen && (
          <div className="absolute top-10 left-0 right-0 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50">
            {results.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <p className="text-sm text-gray-400">
                  No results for &ldquo;{query}&rdquo;
                </p>
              </div>
            ) : (
              <>
                <div className="px-4 py-2.5 border-b border-gray-50 flex items-center justify-between">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    {results.length} result{results.length !== 1 ? "s" : ""}
                  </p>
                  <p className="text-[11px] text-gray-300">company members</p>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {results.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors cursor-default"
                    >
                      <Avatar image={u.image} name={u.name} size={8} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {u.name ?? "—"}
                        </p>
                        <p className="text-xs text-gray-400 truncate">
                          {u.designation ?? "Employee"}
                          {u.department && (
                            <span className="text-gray-300 mx-1">·</span>
                          )}
                          {u.department}
                        </p>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-50 text-violet-600 shrink-0">
                        {roleTag(u.role)}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Mobile search icon */}
      <button className="sm:hidden flex items-center justify-center w-8 h-8 text-white/50 hover:text-white transition-colors">
        <Search className="w-4 h-4" />
      </button>

      <div className="flex-1" />
      {/* Profile dropdown */}
      <div className="relative" ref={dropRef}>
        <button
          onClick={() => setProfileOpen((o) => !o)}
          className="flex items-center gap-2 px-2 cursor-pointer py-1 rounded-lg hover:bg-white/10 transition-colors"
        >
          <Avatar image={userImage} name={userName} size={8} />
          <ChevronDown className="w-3.5 h-3.5 text-white/50" />
        </button>

        {profileOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setProfileOpen(false)}
            />
            <div className="absolute right-0 top-10 z-20 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
              <div className="px-4 py-3 bg-violet-50 border-b border-gray-100">
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {userName ?? userEmail}
                </p>
                <p className="text-xs text-gray-500 truncate">{userEmail}</p>
                <span className="inline-block mt-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 capitalize">
                  {userRole.toLowerCase().replace("_", " ")}
                </span>
              </div>
              <div className="py-1">
                <Link
                  href="/dashboard/me"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <User className="w-4 h-4 text-gray-400" /> My Profile
                </Link>
              </div>
              <div className="py-1 border-t border-gray-100">
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
