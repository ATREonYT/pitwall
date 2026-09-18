"use client";

import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/workspace/page-header";

/**
 * A view with underline tabs in its header: title first, tabs beside it, actions on the right.
 * Tab state is local until the tickets add URL state.
 */
export function ViewTabs({ title, example = true, actions, tabs, defaultValue, children }: { title: string; example?: boolean; actions?: ReactNode; tabs: { value: string; label: string }[]; defaultValue: string; children: ReactNode }) {
  const list = (
    <TabsList variant="line" className="h-8 gap-0">
      {tabs.map((tab) => (
        <TabsTrigger key={tab.value} value={tab.value} className="text-muted-foreground data-[state=active]:text-foreground h-8 rounded-none px-2.5 text-[13px] font-medium after:bg-brand">
          {tab.label}
        </TabsTrigger>
      ))}
    </TabsList>
  );
  return (
    <Tabs defaultValue={defaultValue} className="gap-0">
      <PageHeader title={title} example={example} tabs={list} actions={actions} />
      {children}
    </Tabs>
  );
}

export { TabsContent as ViewTab };
