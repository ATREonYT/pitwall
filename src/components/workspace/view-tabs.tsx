"use client";

import { BookOpen, Box, CalendarDays, Camera, ChartGantt, ChartScatter, ClipboardCheck, Columns3, Download, Gauge, Hammer, Handshake, Image as ImageIcon, Layers, LayoutPanelLeft, ListChecks, MessagesSquare, Mic, Palette, Radio, Receipt, Target, Timer, TriangleAlert, Wind, Wrench, Zap, type LucideIcon } from "lucide-react";
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { SECTION_ICONS } from "@/components/shell/nav-icons";
import { PageHeader } from "@/components/workspace/page-header";
import { TabRow } from "@/components/workspace/tab-row";
import { ViewSwitch } from "@/components/workspace/view-switch";
import { messages } from "@/lib/messages";
import { AREA_SECTIONS, activeKey, activeSection, type SectionArea } from "@/lib/nav";
import { replaceQuery } from "@/lib/season/url";
import { cn } from "@/lib/utils";
import { usePathname, useSearchParams } from "@/lib/workspace-navigation";

/** The mark beside each view, so a row of views reads the way a database's views do. */
const TAB_ICONS: Record<string, LucideIcon> = {
  schedule: CalendarDays,
  calendar: CalendarDays,
  playbook: BookOpen,
  timeline: ChartGantt,
  board: Columns3,
  workload: Gauge,
  risks: TriangleAlert,
  versions: Layers,
  aero: Wind,
  viewer: Box,
  spec: ClipboardCheck,
  workshop: Wrench,
  build: Hammer,
  time: Timer,
  runs: ChartScatter,
  starts: Zap,
  sponsors: Handshake,
  budget: Receipt,
  progress: Target,
  channels: Radio,
  posts: ImageIcon,
  evidence: Camera,
  checklist: ListChecks,
  exports: Download,
  talk: Mic,
  questions: MessagesSquare,
  stand: LayoutPanelLeft,
  identity: Palette,
};

/**
 * A page with a row of places under its title and the chosen one below it.
 *
 * On its own (Plan) the row is the page's own views. Given an `area`, the row is that area's
 * places, some of them other pages: Engineering runs from the build to the race, Team from the
 * money to the portfolio, and the title is the area's. A page whose views are places in that row,
 * as the car's are, shows them there; a page whose views are its own (a race's time, runs and
 * starts) shows them in a switch at the top of its content, as Plan's calendar and board are.
 *
 * The chosen view lives in the URL (?tab=board) so warnings and other screens can deep-link into it.
 */
export function ViewTabs({ title, subtitle, actions, tabs, defaultValue, area, children }: { title: string; subtitle?: string; actions?: ReactNode; tabs: { value: string; label: string }[]; defaultValue: string; area?: SectionArea; children: ReactNode }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const current = params?.get("tab") ?? null;
  const value = tabs.some((tab) => tab.value === current) ? (current as string) : defaultValue;
  const choose = (next: string) => replaceQuery({ tab: next === defaultValue ? null : next });
  const page = activeKey(pathname);
  // The car's views are places in Engineering's row; a race's are its own.
  const ownViews = !area || AREA_SECTIONS[area].filter((section) => section.page === page).length <= 1;
  const here = area ? activeSection(area, pathname, current) : null;

  const row = area ? (
    <AreaRow area={area} />
  ) : (
    <TabRow label={title} items={tabs.map((tab) => ({ key: tab.value, label: tab.label, icon: TAB_ICONS[tab.value], active: tab.value === value, onSelect: () => choose(tab.value) }))} />
  );
  const panels = Children.toArray(children).filter((child): child is ReactElement<{ value: string }> => isValidElement(child));
  const panel = panels.find((child) => child.props.value === value) ?? panels[0];
  return (
    <div className="flex flex-col" data-area={area}>
      <PageHeader title={area ? messages.nav.areas[area] : title} subtitle={subtitle} tabs={row} actions={actions} />
      {area && ownViews && tabs.length > 1 ? (
        <div className="gutter flex items-center px-4 pt-4 md:px-6">
          <ViewSwitch label={here ? messages.nav.sections[here.key] : title} value={value} options={tabs.map((tab) => ({ value: tab.value, label: tab.label, icon: TAB_ICONS[tab.value] }))} onChange={choose} />
        </div>
      ) : null}
      {panel ? cloneElement(panel, { key: value }) : null}
    </div>
  );
}

/**
 * The row of an area's places. A place on this same page switches in place, the way a view does;
 * one on another page is a link to it.
 */
export function AreaRow({ area }: { area: SectionArea }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const page = activeKey(pathname);
  const here = activeSection(area, pathname, params?.get("tab") ?? null);
  return (
    <TabRow
      label={messages.nav.areas[area]}
      items={AREA_SECTIONS[area].map((section) => ({
        key: section.key,
        label: messages.nav.sections[section.key],
        icon: SECTION_ICONS[section.key],
        active: here?.key === section.key,
        ...(section.page === page && pathname === `/app/${page}` ? { onSelect: () => replaceQuery({ tab: section.tab }) } : { href: section.href }),
      }))}
    />
  );
}

/** A view's content. It arrives with a 150 ms fade, no movement: a switch happens tens of times a day. */
export function ViewTab({ value, className, children }: { value: string; className?: string; children?: ReactNode }) {
  return (
    <div data-view={value} className={cn("animate-in fade-in-0 duration-150 ease-out motion-reduce:animate-none", className)}>
      {children}
    </div>
  );
}
