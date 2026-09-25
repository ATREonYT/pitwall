"use client";

import { BookOpen, Box, CalendarDays, Camera, ChartGantt, ChartScatter, ClipboardCheck, Columns3, Download, Gauge, Hammer, Handshake, Image as ImageIcon, Layers, LayoutPanelLeft, ListChecks, MessagesSquare, Mic, Palette, Radio, Receipt, Target, Timer, TriangleAlert, Wind, Wrench, Zap, type LucideIcon } from "lucide-react";
import { useSearchParams } from "@/lib/workspace-navigation";
import type { ReactNode } from "react";
import type * as React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/workspace/page-header";
import { replaceQuery } from "@/lib/season/url";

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
 * A view with underlined tabs in its header, each with its mark. The active tab lives in the URL
 * (?tab=board) so warnings and other screens can deep-link into it.
 */
export function ViewTabs({ title, subtitle, example = true, actions, tabs, defaultValue, children }: { title: string; subtitle?: string; example?: boolean; actions?: ReactNode; tabs: { value: string; label: string }[]; defaultValue: string; children: ReactNode }) {
  const params = useSearchParams();
  const current = params.get("tab");
  const value = tabs.some((tab) => tab.value === current) ? (current as string) : defaultValue;
  const list = (
    <TabsList variant="line" className="border-hairline h-9 w-full justify-start gap-1 rounded-none border-b p-0">
      {tabs.map((tab) => {
        const Icon = TAB_ICONS[tab.value];
        return (
          <TabsTrigger key={tab.value} value={tab.value} className="text-muted-foreground hover:text-foreground data-[state=active]:text-foreground h-full flex-none gap-1.5 rounded-md px-2.5 text-[0.8125rem] font-medium after:bottom-[-1px] data-[state=active]:bg-transparent data-[state=active]:shadow-none">
            {Icon ? <Icon className="size-3.5" aria-hidden="true" /> : null}
            {tab.label}
          </TabsTrigger>
        );
      })}
    </TabsList>
  );
  return (
    <Tabs
      value={value}
      onValueChange={(next) => replaceQuery({ tab: next === defaultValue ? null : next })}
      className="gap-0"
    >
      <PageHeader title={title} subtitle={subtitle} example={example} tabs={list} actions={actions} />
      {children}
    </Tabs>
  );
}

/** A view's content. It arrives with a 150 ms fade, no movement: a switch happens tens of times a day. */
export function ViewTab({ className, ...props }: React.ComponentProps<typeof TabsContent>) {
  return <TabsContent {...props} className={cn("data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:duration-150 data-[state=active]:ease-out motion-reduce:data-[state=active]:animate-none", className)} />;
}
