"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { BottomBar } from "@/components/shell/bottom-bar";
import type { UserSummary } from "@/components/shell/nav-user";
import type { TeamSwitcherProps } from "@/components/shell/team-switcher";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Wordmark } from "@/components/ui/wordmark";
import { CommandKeys } from "@/components/workspace/command-palette";
import { messages } from "@/lib/messages";

export interface AppShellProps extends TeamSwitcherProps {
  user: UserSummary;
  children: ReactNode;
}

/**
 * Product shell on the shadcn sidebar block: collapsible icon sidebar from 768px up, a bottom
 * bar with a More sheet below that, and a slim header (SPEC §3, adapted to the template).
 */
export function AppShell({ team, teams, user, children }: AppShellProps) {
  const pathname = usePathname();
  return (
    <SidebarProvider>
      <a
        href="#main"
        className="bg-primary text-primary-foreground sr-only rounded-md px-3 py-2 focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-60"
      >
        {messages.nav.skipToContent}
      </a>
      <AppSidebar team={team} teams={teams} user={user} />
      <SidebarInset>
        <header className="bg-background/85 sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b px-4 backdrop-blur-sm md:h-12 md:rounded-t-xl">
          <SidebarTrigger className="-ml-1 hidden md:inline-flex" aria-label={messages.nav.toggleSidebar} />
          <Separator orientation="vertical" className="mr-2 hidden data-[orientation=vertical]:h-4 md:block" />
          <Wordmark className="md:hidden" />
          <span className="text-muted-foreground hidden text-xs md:inline">{team.name}</span>
          <div className="ml-auto flex items-center gap-2">
            <Badge variant="outline" className="rounded-full md:hidden" data-testid="active-team-mobile">
              {team.name}
            </Badge>
            <CommandKeys />
          </div>
        </header>
        {/* SidebarInset is the <main> landmark; this wrapper is the skip-link target and phone padding. */}
        <div id="main" className="flex flex-1 flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-0">
          {children}
        </div>
      </SidebarInset>
      <BottomBar pathname={pathname} className="md:hidden" />
    </SidebarProvider>
  );
}
