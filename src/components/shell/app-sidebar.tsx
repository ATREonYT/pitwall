"use client";

import { CircleQuestionMark, Palette } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { usePathname } from "@/lib/workspace-navigation";
import type * as React from "react";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import { NavUser, type UserSummary } from "@/components/shell/nav-user";
import { TeamSwitcher, type TeamSwitcherProps } from "@/components/shell/team-switcher";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail } from "@/components/ui/sidebar";
import { Wordmark } from "@/components/ui/wordmark";
import { SearchButton } from "@/components/workspace/command-palette";
import { messages } from "@/lib/messages";

const w = messages.workspace;
import { RAIL_GROUPS, isActive } from "@/lib/nav";
import { useUi } from "@/lib/season/ui-store";

export interface AppSidebarProps extends React.ComponentProps<typeof Sidebar>, TeamSwitcherProps {
  user: UserSummary;
}

/** Desktop navigation: team, search, the sections in three groups, you. Nothing else. */
export function AppSidebar({ team, teams, user, ...props }: AppSidebarProps) {
  const pathname = usePathname();
  const open = useUi((state) => state.open);
  const setHelp = useUi((state) => state.setHelp);
  return (
    <Sidebar collapsible="icon" variant="inset" data-testid="app-sidebar" {...props}>
      <SidebarHeader className="gap-2">
        <Wordmark href="/app/today" className="h-8 px-2 group-data-[collapsible=icon]:px-0" />
        <TeamSwitcher team={team} teams={teams} />
        <SearchButton variant="sidebar" />
      </SidebarHeader>
      <SidebarContent>
        {RAIL_GROUPS.map((group) => (
          <SidebarGroup key={group.key} className="py-0">
            <SidebarGroupLabel className="label-mono text-muted-foreground/70 h-7 px-2">{messages.nav.groups[group.key]}</SidebarGroupLabel>
            <SidebarMenu className="gap-px">
              {group.items.map((item) => {
                const Icon = NAV_ICONS[item.key];
                const label = messages.nav[item.key];
                const active = isActive(pathname, item.href);
                return (
                  <SidebarMenuItem key={item.key}>
                    <SidebarMenuButton asChild isActive={active} tooltip={label} className="h-8 rounded-md text-[0.84375rem] data-[active=true]:font-medium">
                      <Link href={item.href} aria-current={active ? "page" : undefined} data-hint={`g${item.shortcut}`} className="after:text-muted-foreground/50 after:ml-auto after:font-mono after:text-[0.625rem] after:opacity-0 after:transition-opacity after:content-[attr(data-hint)] group-data-[collapsible=icon]:after:hidden hover:after:opacity-100">
                        <Icon className={active ? "text-brand-foreground" : undefined} />
                        <span>{label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="gap-1">
        <SidebarMenu className="gap-0.5">
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => open({ kind: "identity" })} tooltip={w.identity.button} className="h-8 rounded-lg text-[0.8125rem]">
              <Palette />
              <span>{w.identity.button}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => setHelp(true)} tooltip={w.help.button} className="h-8 rounded-lg text-[0.8125rem]" data-tour="help">
              <CircleQuestionMark />
              <span>{w.help.button}</span>
              <kbd className="label-mono text-muted-foreground/60 ml-auto text-[0.625rem] group-data-[collapsible=icon]:hidden">?</kbd>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
