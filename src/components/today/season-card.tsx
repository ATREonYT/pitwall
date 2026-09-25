"use client";

import { ArrowRight } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { Meter } from "@/components/workspace/stat";
import { fill, messages } from "@/lib/messages";
import { addDays, isUnplanned, shortDate, tasksForMilestone, todayDate } from "@/lib/season/derive";
import { currentPhase } from "@/lib/season/plan";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const s = messages.screens.today.season;
const t = messages.screens.today;
/** Milestones listed before the rest waits on the timeline. */
const RUNNING = 3;

function Countdown({ label, days, date, urgent }: { label: string; days: number; date: string; urgent: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="col-head truncate">{label}</span>
      <span className={cn("metric", urgent && "text-danger")}>
        {days}
        <span className="text-muted-foreground ml-1 text-sm font-normal">{s.days}</span>
      </span>
      <span className="num text-muted-foreground/80 text-xs">{date}</span>
    </div>
  );
}

/**
 * Where the season stands, in one card: how far off the deadline and the event are, the week and
 * the part of the season the team is in, and what is running this week. Each number carries its
 * context, and colour appears only when a date is inside a week.
 */
export function SeasonCard() {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const { team } = season;

  if (isUnplanned(season)) {
    return (
      <section data-tour="season-strip" aria-labelledby="season-card-title" className="bg-panel border-border/50 flex flex-col gap-2 rounded-xl border px-4 py-4">
        <h2 id="season-card-title" className="col-head">
          {s.title}
        </h2>
        <p className="text-sm">
          <span className="text-muted-foreground">{t.unplanned.event}: </span>
          {t.unplanned.notSet}
        </p>
        <Link href="/app/plan?tab=playbook&setup=1" className="text-foreground inline-flex w-fit items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
          {t.unplanned.set}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </section>
    );
  }

  const today = todayDate(season);
  const phase = currentPhase(season);
  const running = season.milestones.filter((milestone) => milestone.start <= team.week && team.week <= milestone.end);

  return (
    <section data-tour="season-strip" aria-labelledby="season-card-title" className="bg-panel border-border/50 flex flex-col gap-3.5 rounded-xl border px-4 py-4">
      <div className="flex items-baseline gap-2">
        <h2 id="season-card-title" className="col-head">
          {s.title}
        </h2>
        <span className="text-muted-foreground ml-auto truncate text-xs">
          {fill(s.week, { week: team.week, total: team.totalWeeks })} · {messages.playbook.phases[phase].title}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Countdown label={s.deadline} days={team.event.deadlineDaysOut} date={shortDate(addDays(today, team.event.deadlineDaysOut))} urgent={team.event.deadlineDaysOut <= 7} />
        <Countdown label={team.event.name} days={team.event.daysOut} date={shortDate(addDays(today, team.event.daysOut))} urgent={team.event.daysOut <= 7} />
      </div>
      <Meter value={team.week} max={team.totalWeeks} tone="brand" className="h-1 w-auto" />

      <div className="flex flex-col gap-1">
        <span className="text-muted-foreground text-[0.6875rem] font-medium">{s.running}</span>
        {running.length === 0 ? <p className="text-muted-foreground text-sm">{s.none}</p> : null}
        <ul className="flex flex-col">
          {running.slice(0, RUNNING).map((milestone) => {
            const tasks = tasksForMilestone(season, milestone.id);
            const done = tasks.filter((task) => task.status === "done").length;
            return (
              <li key={milestone.id}>
                <button type="button" onClick={() => open({ kind: "milestone", id: milestone.id })} className="row-item hover:bg-accent/60 -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors">
                  <span className="min-w-0 flex-1 truncate text-[0.8125rem]">{milestone.title}</span>
                  <span className="num text-muted-foreground shrink-0 text-xs" aria-label={fill(s.progress, { done, total: tasks.length })}>
                    {done}/{tasks.length}
                  </span>
                  <Meter value={done} max={Math.max(tasks.length, 1)} tone={done === tasks.length && tasks.length > 0 ? "ok" : "brand"} className="h-1 w-14 shrink-0" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <Link href="/app/plan?tab=timeline" className="text-foreground/80 hover:text-foreground inline-flex w-fit items-center gap-1 text-xs font-medium underline-offset-4 hover:underline">
        {s.timeline}
        <ArrowRight className="size-3" aria-hidden="true" />
      </Link>
    </section>
  );
}
