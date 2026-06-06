"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  User,
  UserPlus,
  Sparkles,
  LogOut,
} from "lucide-react";

const NAV = [
  { href: "/dashboard", icon: Home, label: "Home" },
  { href: "/dashboard/me", icon: User, label: "Me" },
  { href: "/dashboard/new-joinee", icon: UserPlus, label: "Joinee" },
  { href: "/dashboard/ai-resume", icon: Sparkles, label: "AI Check" },
];

export default function HRSidebar() {
  const pathname = usePathname();

  const navItem = (href: string, Icon: React.ElementType, label: string, badge?: number, active?: boolean) => (
    <Link
      key={href}
      href={href}
      title={label}
      className={`relative flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl w-14 transition-all group ${
        active
          ? "bg-white/15 text-white"
          : "text-white/50 hover:text-white/80 hover:bg-white/8"
      }`}
    >
      {badge && (
        <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
          {badge}
        </span>
      )}
      <Icon className="w-5 h-5 shrink-0" />
      <span className="text-[9px] font-medium leading-none">{label}</span>
    </Link>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-17.5 bg-[#1a1a2e] flex-col items-center py-4 gap-1 shrink-0 h-full">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return navItem(href, Icon, label, undefined, active);
        })}
        <div className="flex-1" />
        <Link
          href="/api/auth/signout"
          title="Sign out"
          className="flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl w-14 text-white/30 hover:text-white/60 hover:bg-white/8 transition-all"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-[9px] font-medium">Logout</span>
        </Link>
      </aside>

      {/* Mobile bottom nav — only show first 5 items */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#1a1a2e] border-t border-white/10 flex items-center justify-around px-2 py-1 safe-area-inset-bottom">
        {NAV.slice(0, 5).map(({ href, icon: Icon, label }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all ${
                active ? "text-white" : "text-white/40 hover:text-white/70"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[9px] font-medium">{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
