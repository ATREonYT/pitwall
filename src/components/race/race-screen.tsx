"use client";

import { LogRun } from "@/components/race/log-run";
import { RunsView } from "@/components/race/runs-view";
import { StartsView } from "@/components/race/starts-view";
import { TimeView } from "@/components/race/time-view";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { messages } from "@/lib/messages";

const t = messages.screens.race;

/**
 * Race: the time still to find and where it is, every run off the timing gate, and the start
 * lights to practise on. Everything else in the workspace gets the car to the track; this is
 * where the track answers back.
 */
export function RaceScreen() {
  const tabs = [
    { value: "time", label: t.tabs.time },
    { value: "runs", label: t.tabs.runs },
    { value: "starts", label: t.tabs.starts },
  ];
  return (
    <ViewTabs area="engineering" title={t.title} subtitle={t.blurb} tabs={tabs} defaultValue="time" actions={<LogRun />}>
      <ViewTab value="time">
        <TimeView />
      </ViewTab>
      <ViewTab value="runs">
        <RunsView />
      </ViewTab>
      <ViewTab value="starts">
        <StartsView />
      </ViewTab>
    </ViewTabs>
  );
}
