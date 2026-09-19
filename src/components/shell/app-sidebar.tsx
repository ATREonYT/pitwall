"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type * as React from "react";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import { NavUser, type UserSummary } from "@/components/shell/nav-user";
import { TeamSwitcher, type TeamSwitcherProps } from "@/components/shell/team-switcher";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail } from "@/components/ui/sidebar";
import { Wordmark } from "@/components/ui/wordmark";
import { SearchButton } from "@/components/workspace/command-palette";
import { messages } from "@/lib/messages";
import { RAIL_ITEMS, isActive } from "@/lib/nav";

export interface AppSidebarProps extends React.ComponentProps<typeof Sidebar>, TeamSwitcherProps {
  user: UserSummary;
}

/** Desktop navigation: team, search, sections, you. Nothing else. */
export function AppSidebar({ team, teams, user, ...props }: AppSidebarProps) {
  const pathname = usePathname();
  return (
    <Sidebar collapsible="icon" variant="inset" data-testid="app-sidebar" {...props}>
      <SidebarHeader className="gap-2">
        <Wordmark href="/" className="h-8 px-2 group-data-[collapsible=icon]:px-0" />
        <TeamSwitcher team={team} teams={teams} />
        <SearchButton variant="sidebar" />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="pt-0">
          <SidebarMenu className="gap-0.5">
            {RAIL_ITEMS.map((item) => {
              const Icon = NAV_ICONS[item.key];
              const label = messages.nav[item.key];
              const active = isActive(pathname, item.href);
              return (
                <SidebarMenuItem key={item.key}>
                  <SidebarMenuButton asChild isActive={active} tooltip={label} className="h-9 rounded-lg text-[0.84375rem] data-[active=true]:font-medium">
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
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
