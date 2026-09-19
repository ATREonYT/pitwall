"use client";

import { useSearchParams } from "@/lib/workspace-navigation";
import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/workspace/page-header";
import { replaceQuery } from "@/lib/season/url";

/**
 * A view with underline tabs in its header. The active tab lives in the URL (?tab=board) so
 * warnings and other screens can deep-link into it.
 */
export function ViewTabs({ title, subtitle, example = true, actions, tabs, defaultValue, children }: { title: string; subtitle?: string; example?: boolean; actions?: ReactNode; tabs: { value: string; label: string }[]; defaultValue: string; children: ReactNode }) {
  const params = useSearchParams();
  const current = params.get("tab");
  const value = tabs.some((tab) => tab.value === current) ? (current as string) : defaultValue;
  const list = (
    <TabsList className="bg-panel h-9 gap-0.5 rounded-full p-1">
      {tabs.map((tab) => (
        <TabsTrigger key={tab.value} value={tab.value} className="text-muted-foreground data-[state=active]:bg-accent data-[state=active]:text-foreground h-7 rounded-full px-3 text-[0.8125rem] font-medium data-[state=active]:shadow-none">
          {tab.label}
        </TabsTrigger>
      ))}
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

export { TabsContent as ViewTab };
