"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { PillNavbar } from "./dashboard/PillNavbar";
import { useAuth } from "@/contexts/AuthContext";

export function GlobalNavbar({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, isGuest, skipSignIn } = useAuth();
  const pathname = usePathname();

  // Seamless guest activation: allow accessing any feature directly without sign-in
  useEffect(() => {
    if (!loading && !user && pathname) {
      const noAutoGuestPaths = ['/', '/auth', '/maintenance', '/banned'];
      const isExcluded = noAutoGuestPaths.some(p => p === '/' ? pathname === '/' : pathname.startsWith(p));
      if (!isExcluded) {
        skipSignIn({ silent: true });
      }
    }
  }, [user, loading, pathname, skipSignIn]);

  // Hide floating dock only on auth, admin, banned, and maintenance pages
  const hiddenRoutes = ['/auth', '/banned', '/maintenance', '/admin', '/subadmin', '/ai-tutor', '/interview'];
  const isHiddenRoute = !pathname || hiddenRoutes.some(route => pathname.startsWith(route));

  return (
    <div className="flex flex-col min-h-screen">
      {!isHiddenRoute && (
        <PillNavbar 
          variant={profile?.role === 'mentor' ? 'mentor' : 'student'} 
          avatarUrl={profile?.photo_url || ""} 
          avatarFallback={profile?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "G"} 
          isAuthenticated={!!user}
          isGuest={isGuest}
        />
      )}
      <div className={!isHiddenRoute ? "pt-[72px] md:pt-[88px] flex-1 flex flex-col" : "flex-1 flex flex-col"}>
        {children}
      </div>
    </div>
  );
}
