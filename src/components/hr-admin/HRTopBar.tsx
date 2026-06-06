"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import {
  Search,
  Bell,
  ChevronDown,
  LogOut,
  Settings,
  User,
} from "lucide-react";
import { signOut } from "next-auth/react";

interface Props {
  companyName: string;
  userName: string | null;
  userEmail: string;
  userImage: string | null;
  userRole: string;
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
    return (
      // eslint-disable-next-line @next/next/no-img-element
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

export default function HRTopBar({
  companyName,
  userName,
  userEmail,
  userImage,
  userRole,
}: Props) {
  const [search, setSearch] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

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

      {/* Search bar — hidden on mobile */}
      <div className="flex-1 max-w-xl relative hidden sm:block">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/40" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search employees or actions (Ex. Apply Leave)"
          className="w-full h-8 bg-white/10 text-white placeholder-white/40 text-xs rounded-lg pl-8 pr-4 focus:outline-none focus:bg-white/15 focus:ring-1 focus:ring-violet-400 transition-all"
        />
        <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] text-white/30 font-mono hidden lg:block">
          ⌘K
        </kbd>
      </div>
      {/* Mobile search icon */}
      <button className="sm:hidden flex items-center justify-center w-8 h-8 text-white/50 hover:text-white transition-colors">
        <Search className="w-4 h-4" />
      </button>

      <div className="flex-1" />

      {/* Notification bell */}
      <button className="relative w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors">
        <Bell className="w-4.5 h-4.5" />
        <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
      </button>

      {/* Profile dropdown */}
      <div className="relative" ref={dropRef}>
        <button
          onClick={() => setProfileOpen((o) => !o)}
          className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-white/10 transition-colors"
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
                  href="/dashboard/profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <User className="w-4 h-4 text-gray-400" /> My Profile
                </Link>
                <Link
                  href="/dashboard/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Settings className="w-4 h-4 text-gray-400" /> Settings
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
