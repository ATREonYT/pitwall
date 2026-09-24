"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { fill, messages } from "@/lib/messages";
import { useOnboarding } from "@/lib/onboarding";
import { useSeason } from "@/lib/season/store";
import type { Milestone, Season } from "@/lib/season/types";

const w = messages.workspace;

const finished = (season: Season, id: string) => {
  const tasks = season.tasks.filter((task) => task.milestoneId === id);
  return tasks.length > 0 && tasks.every((task) => task.status === "done");
};

/** What comes after a milestone: what waits on it first, else the next one to start. */
function after(season: Season, milestone: Milestone): Milestone | undefined {
  const open = season.milestones.filter((entry) => entry.id !== milestone.id && !finished(season, entry.id) && entry.end >= season.team.week);
  const waiting = open.filter((entry) => entry.dependsOn.includes(milestone.id)).sort((a, b) => a.start - b.start);
  return waiting[0] ?? open.filter((entry) => entry.start >= milestone.start).sort((a, b) => a.start - b.start)[0];
}

/**
 * Listens to the season and answers what just happened: the getting-started list ticks itself
 * when a person does one of its things, and a milestone whose last task is done is marked with a
 * note of what comes next. Renders nothing.
 */
export function SeasonSignals() {
  const mark = useOnboarding((state) => state.mark);
  const hydrate = useOnboarding((state) => state.hydrate);

  useEffect(() => hydrate(), [hydrate]);

  useEffect(
    () =>
      useSeason.subscribe((state, previous) => {
        // A team's workspace arriving (or another team's) is not something that just happened.
        if (state.season === previous.season || state.season.team.id !== previous.season.team.id) return;
        const season = state.season;
        const before = new Map(previous.season.tasks.map((task) => [task.id, task]));
        for (const task of season.tasks) {
          const was = before.get(task.id);
          if (!was) {
            if (task.playId) mark("plan");
            continue;
          }
          if (task.status === "done" && was.status !== "done") mark("finish");
          if (task.assigneeId && task.assigneeId !== was.assigneeId && task.assigneeId !== season.me) mark("handout");
        }
        if (season.checkins.length > previous.season.checkins.length) mark("checkin");
        if (season.evidence.length > previous.season.evidence.length) mark("evidence");

        for (const milestone of season.milestones) {
          if (!finished(season, milestone.id) || finished(previous.season, milestone.id) || !previous.season.milestones.some((entry) => entry.id === milestone.id)) continue;
          const next = after(season, milestone);
          const when = next ? (next.point || next.start === next.end ? fill(w.weekOne, { week: next.start }) : fill(w.weekRange, { from: next.start, to: next.end })) : "";
          toast.success(next ? fill(w.milestoneNext, { title: milestone.title, next: next.title, when }) : fill(w.milestoneDone, { title: milestone.title }));
        }
      }),
    [mark],
  );

  return null;
}
