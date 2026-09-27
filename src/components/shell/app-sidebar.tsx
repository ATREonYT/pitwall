"use client";

import { ChevronDown, CircleQuestionMark, Palette } from "lucide-react";
import { useEffect, useState } from "react";
import type * as React from "react";
import Link, { usePathname, useSearchParams } from "@/lib/workspace-navigation";
import { AREA_ICONS, NAV_ICONS } from "@/components/shell/nav-icons";
import { NavUser, type UserSummary } from "@/components/shell/nav-user";
import { TeamSwitcher, type TeamSwitcherProps } from "@/components/shell/team-switcher";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarRail } from "@/components/ui/sidebar";
import { Wordmark } from "@/components/ui/wordmark";
import { SearchButton } from "@/components/workspace/command-palette";
import { AskButton } from "@/components/workspace/race-engineer";
import { messages } from "@/lib/messages";
import { AREAS, AREA_SECTIONS, MORE_ITEMS, RAIL_ITEMS, activeArea, activeSection, isActive, type SectionArea } from "@/lib/nav";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const w = messages.workspace;
const hintClass = "after:text-muted-foreground/50 after:ml-auto after:font-mono after:text-[0.625rem] after:opacity-0 after:transition-opacity after:content-[attr(data-hint)] group-data-[collapsible=icon]:after:hidden hover:after:opacity-100";
/** The "g" letter for a page, shown on hover. */
const hint = (href: string) => {
  const item = RAIL_ITEMS.find((entry) => entry.href === href);
  return item ? `g${item.shortcut}` : undefined;
};

/**
 * Desktop navigation: team, search, five places, you. Engineering and Team open to show their
 * places while you are in them; More opens on a press, and on its own when you are in one of its
 * pages. Nothing else.
 */
export function AppSidebar({ team, teams, user, ...props }: AppSidebarProps) {
  const pathname = usePathname();
  const params = useSearchParams();
  const area = activeArea(pathname);
  const [moreOpen, setMoreOpen] = useState(area === "more");
  useEffect(() => {
    if (area === "more") setMoreOpen(true);
  }, [area]);
  const open = useUi((state) => state.open);
  const setHelp = useUi((state) => state.setHelp);
  return (
    <Sidebar collapsible="icon" variant="inset" data-testid="app-sidebar" {...props}>
      <SidebarHeader className="gap-2">
        <Wordmark href="/app/today" className="h-8 px-2 group-data-[collapsible=icon]:px-0" />
        <TeamSwitcher team={team} teams={teams} />
        <SearchButton variant="sidebar" />
        <AskButton variant="sidebar" />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="pt-1">
          <SidebarMenu className="gap-px">
            {AREAS.map((entry) => {
              const Icon = AREA_ICONS[entry.key];
              const label = messages.nav.areas[entry.key];
              const here = area === entry.key;
              if (entry.key === "more") {
                return (
                  <SidebarMenuItem key={entry.key}>
                    <SidebarMenuButton onClick={() => setMoreOpen((value) => !value)} aria-expanded={moreOpen} tooltip={label} className={cn("h-8 rounded-md text-sm", here && "font-medium")}>
                      <Icon className={here ? "text-brand-foreground" : undefined} />
                      <span>{label}</span>
                      <ChevronDown className={cn("text-muted-foreground ml-auto size-3.5 transition-transform group-data-[collapsible=icon]:hidden", moreOpen && "rotate-180")} aria-hidden="true" />
                    </SidebarMenuButton>
                    {moreOpen ? (
                      <SidebarMenuSub>
                        {MORE_ITEMS.map((item) => {
                          const ItemIcon = NAV_ICONS[item.key];
                          const current = isActive(pathname, item.href);
                          return (
                            <SidebarMenuSubItem key={item.key}>
                              <SidebarMenuSubButton asChild isActive={current} className="h-8 text-sm">
                                <Link href={item.href} aria-current={current ? "page" : undefined} data-hint={hint(item.href)} className={hintClass}>
                                  <ItemIcon />
                                  <span>{messages.nav[item.key]}</span>
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          );
                        })}
                      </SidebarMenuSub>
                    ) : null}
                  </SidebarMenuItem>
                );
              }
              const sections = entry.key === "engineering" || entry.key === "enterprise" ? AREA_SECTIONS[entry.key] : null;
              const place = sections && here ? activeSection(entry.key as SectionArea, pathname, params?.get("tab") ?? null) : null;
              return (
                <SidebarMenuItem key={entry.key}>
                  <SidebarMenuButton asChild isActive={here && !sections} tooltip={label} className={cn("h-8 rounded-md text-sm", here && "font-medium")}>
                    <Link href={entry.href!} aria-current={here && !sections ? "page" : undefined} data-hint={hint(entry.href!)} className={hintClass}>
                      <Icon className={here ? "text-brand-foreground" : undefined} />
                      <span>{label}</span>
                    </Link>
                  </SidebarMenuButton>
                  {sections && here ? (
                    <SidebarMenuSub>
                      {sections.map((section) => {
                        const current = place?.key === section.key;
                        return (
                          <SidebarMenuSubItem key={section.key}>
                            <SidebarMenuSubButton asChild isActive={current} className="h-8 text-sm">
                              <Link href={section.href} aria-current={current ? "page" : undefined} data-hint={section.tab ? undefined : hint(section.href)} className={hintClass}>
                                <span>{messages.nav.sections[section.key]}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        );
                      })}
                    </SidebarMenuSub>
                  ) : null}
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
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

export interface AppSidebarProps extends React.ComponentProps<typeof Sidebar>, TeamSwitcherProps {
  user: UserSummary;
}
