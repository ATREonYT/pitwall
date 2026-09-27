"use client";

import { usePathname, usePreviewMode } from "@/lib/workspace-navigation";
import type { ReactNode } from "react";
import { PageTransition } from "@/components/motion/page-transition";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { BottomBar } from "@/components/shell/bottom-bar";
import { SessionBar } from "@/components/build/session-bar";
import { SeasonSignals } from "@/components/shell/season-signals";
import { TeamTheme } from "@/components/shell/team-theme";
import { WorkspaceBar } from "@/components/shell/workspace-bar";
import type { UserSummary } from "@/components/shell/nav-user";
import type { TeamSwitcherProps } from "@/components/shell/team-switcher";
import { Badge } from "@/components/ui/badge";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Wordmark } from "@/components/ui/wordmark";
import { CommandKeys, SearchButton } from "@/components/workspace/command-palette";
import { AskButton } from "@/components/workspace/race-engineer";
import { Drawers } from "@/components/workspace/drawers";
import { PresenceTracker } from "@/components/workspace/presence";
import { HelpButton, Shortcuts } from "@/components/workspace/shortcuts";
import { Tour } from "@/components/tour/tour";
import { ProDialog } from "@/components/billing/pro-dialog";
import { messages } from "@/lib/messages";

export interface AppShellProps extends TeamSwitcherProps {
  user: UserSummary;
  children: ReactNode;
}

/**
 * Product shell: a compact sidebar with the search row from 768px up, a breadcrumb bar over
 * every screen, a slim bar with the wordmark on phones, a bottom bar on phones. Views bring
 * their own header.
 */
export function AppShell({ team, teams, user, children }: AppShellProps) {
  const pathname = usePathname();
  const preview = usePreviewMode();
  return (
    <SidebarProvider className="workspace-shell">
      <a href="#main" className="bg-primary text-primary-foreground sr-only rounded-md px-3 py-2 focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-60">
        {messages.nav.skipToContent}
      </a>
      <AppSidebar team={team} teams={teams} user={user} />
      <SidebarInset>
        <WorkspaceBar teamName={team.name} pathname={pathname} preview={preview} />
        <header className="bg-background sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 px-4 md:hidden">
          <Wordmark href="/app/today" />
          <div className="ml-auto flex items-center gap-2">
            <Badge variant="outline" className="border-border/60 rounded-full font-normal" data-testid="active-team-mobile">
              {team.name}
            </Badge>
            <HelpButton />
            <AskButton variant="icon" />
            <SearchButton variant="icon" />
          </div>
        </header>
        <div id="main" className="flex flex-1 flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] md:pb-0">
          <PageTransition>{children}</PageTransition>
        </div>
        <SessionBar />
      </SidebarInset>
      <BottomBar pathname={pathname} className="md:hidden" />
      <CommandKeys />
      <Drawers />
      <TeamTheme />
      <Shortcuts />
      <SeasonSignals />
      <PresenceTracker />
      <Tour />
      <ProDialog />
    </SidebarProvider>
  );
}
