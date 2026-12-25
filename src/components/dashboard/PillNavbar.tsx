"use client";

import { useRouter, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { EclixLogo } from "@/components/EclixLogo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Bot,
  Network,
  Code2,
  ShieldCheck,
  Swords,
  ShieldAlert,
  Home,
  Trophy,
  type LucideIcon
} from "lucide-react";

type NavItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  href: string;
};

const NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Dashboard", icon: Home, href: "/" },
  { id: "ai-tutor", label: "AI Tutor", icon: Bot, href: "/ai-tutor" },
  { id: "concept-graph", label: "Concept Graph", icon: Network, href: "/concept-graph" },
  { id: "debate", label: "Debate Arena", icon: Swords, href: "/debate" },
  { id: "code", label: "Code Tracer", icon: Code2, href: "/code" },
  { id: "exam", label: "Exam Hall", icon: ShieldCheck, href: "/exam" },
  { id: "interview", label: "AI Interview", icon: ShieldAlert, href: "/interview" },
  { id: "leaderboard", label: "Leaderboard", icon: Trophy, href: "/leaderboard" },
];

interface PillNavbarProps {
  variant: "student" | "mentor";
  avatarUrl?: string | null;
  avatarFallback?: string;
  isAuthenticated?: boolean;
  isGuest?: boolean;
}

export function PillNavbar({ avatarUrl, avatarFallback, isAuthenticated, isGuest }: PillNavbarProps) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <nav className="fixed top-3 md:top-6 inset-x-0 z-50 flex justify-center px-2 md:px-4 pointer-events-none select-none">
      <div className="mac-command-dock pointer-events-auto flex items-center gap-1.5 md:gap-3 rounded-full px-3 py-1.5 md:px-4 md:py-2 transition-all duration-300 max-w-[calc(100vw-24px)] md:max-w-none shadow-2xl">
        
        {/* Core Logo */}
        <button
          onClick={() => router.push("/")}
          className="flex items-center justify-center p-2 rounded-full hover:bg-white/10 transition-all duration-200 group relative shrink-0 focus:outline-none"
          title="Orbit Home"
        >
          <EclixLogo className="h-4 w-4 md:h-5 md:w-5 text-white transition-transform duration-200 group-hover:scale-110" />
          
          {/* macOS Dock Tooltip */}
          <span className="hidden md:block absolute bottom-[-42px] left-1/2 -translate-x-1/2 bg-neutral-950/95 border border-white/10 text-[10px] font-bold text-white px-2.5 py-1 rounded-md opacity-0 translate-y-1 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 whitespace-nowrap shadow-2xl tracking-wider backdrop-blur-md">
            ORBIT HOME
          </span>
        </button>

        {/* Divider */}
        <div className="w-[1px] h-4 md:h-5 bg-white/10 shrink-0" />

        {/* Middle Navigation Group - Scrollbar strictly hidden */}
        <div 
          className="flex items-center gap-1 md:gap-1.5 overflow-x-auto overflow-y-hidden no-scrollbar py-1.5 px-2 -mx-2"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <button
                key={item.id}
                onClick={() => router.push(item.href)}
                className={cn(
                  "relative p-2 md:p-2.5 rounded-full transition-all duration-200 group flex items-center justify-center shrink-0 focus:outline-none",
                  isActive
                    ? "bg-[#ff6c37]/15 text-[#ff6c37] border border-[#ff6c37]/30 shadow-[0_0_12px_rgba(255,108,55,0.25)] scale-105"
                    : "text-neutral-400 hover:text-white hover:bg-white/10 hover:scale-105 active:scale-95 border border-transparent"
                )}
              >
                <Icon className={cn("h-4 w-4 md:h-4 md:w-4 transition-transform duration-200", isActive && "text-[#ff6c37]")} />

                {/* Tooltip Label */}
                <span className="hidden md:block absolute bottom-[-42px] left-1/2 -translate-x-1/2 bg-neutral-950/95 border border-white/10 text-[10px] font-bold text-white px-2.5 py-1 rounded-md opacity-0 translate-y-1 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 whitespace-nowrap shadow-2xl tracking-wider backdrop-blur-md">
                  {item.label.toUpperCase()}
                </span>
              </button>
            );
          })}
        </div>

        {/* Divider */}
        <div className="w-[1px] h-4 md:h-5 bg-white/10 shrink-0" />

        {/* Profile Avatar or Login */}
        <div className="relative group shrink-0 flex items-center gap-1.5">
          {isAuthenticated ? (
            <>
              <Avatar
                onClick={() => router.push("/profile")}
                className="cursor-pointer h-7 w-7 md:h-8 md:w-8 border border-white/15 hover:border-[#ff6c37]/50 transition-all hover:scale-105 shadow-md"
              >
                <AvatarImage src={avatarUrl || ""} className="object-cover" referrerPolicy="no-referrer" />
                <AvatarFallback className="bg-neutral-950 text-white font-bold text-xs">
                  {avatarFallback}
                </AvatarFallback>
              </Avatar>
              
              <span className="hidden md:block absolute bottom-[-42px] left-1/2 -translate-x-1/2 bg-neutral-950/95 border border-white/10 text-[10px] font-bold text-white px-2.5 py-1 rounded-md opacity-0 translate-y-1 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 whitespace-nowrap shadow-2xl tracking-wider backdrop-blur-md">
                {isGuest ? "GUEST PROFILE" : "PROFILE"}
              </span>

              {isGuest && (
                <button
                  onClick={() => router.push("/auth")}
                  className="hidden sm:inline-flex h-7 md:h-8 px-3 rounded-full bg-white/10 hover:bg-white text-white hover:text-black font-semibold text-[11px] transition-colors items-center"
                >
                  Sign In
                </button>
              )}
            </>
          ) : (
            <button 
              onClick={() => router.push("/auth")}
              className="h-7 md:h-8 px-3 md:px-4 rounded-full bg-white text-black font-semibold text-[11px] md:text-xs hover:bg-neutral-200 transition-colors"
            >
              Sign In
            </button>
          )}
        </div>

      </div>
    </nav>
  );
}
