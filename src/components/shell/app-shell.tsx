"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { messages } from "@/lib/messages";
import type { MemberRole } from "@/lib/db/schema";
import { BottomBar } from "./bottom-bar";
import { Rail } from "./rail";
import { TopBar, type TeamSummary } from "./top-bar";

export interface AppShellProps {
  team: TeamSummary & { role: MemberRole };
  teams: TeamSummary[];
  children: ReactNode;
}

/** Product shell: left rail on ≥1024px, bottom bar on phones, sticky top bar, main content (SPEC §3). */
export function AppShell({ team, teams, children }: AppShellProps) {
  const pathname = usePathname();
  const [railExpanded, setRailExpanded] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);

  const toggleRail = useCallback(() => setRailExpanded((expanded) => !expanded), []);
  const toggleMore = useCallback(() => setMoreOpen((open) => !open), []);
  const closeMore = useCallback(() => setMoreOpen(false), []);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  return (
    <div className="min-h-dvh lg:flex">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-60 focus:rounded-sm focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-ink"
      >
        {messages.nav.skipToContent}
      </a>
      <Rail pathname={pathname} expanded={railExpanded} onToggle={toggleRail} />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <TopBar team={team} teams={teams} />
        <main id="main" className="flex-1 pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
          {children}
        </main>
      </div>
      <BottomBar pathname={pathname} moreOpen={moreOpen} onMoreToggle={toggleMore} onNavigate={closeMore} />
    </div>
  );
}
