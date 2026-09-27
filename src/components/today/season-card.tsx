"use client";

import { ArrowRight } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { Meter } from "@/components/workspace/stat";
import { fill, messages } from "@/lib/messages";
import { isUnplanned } from "@/lib/season/derive";
import { currentPhase } from "@/lib/season/plan";
import { useSeason } from "@/lib/season/store";
import { cn } from "@/lib/utils";

const s = messages.screens.today.season;
const t = messages.screens.today;

/**
 * Where the season stands, in one line above the day's work: the week and the part of the season
 * the team is in, a thin bar for the weeks gone, and how far off the deadline is, red inside a
 * week. The line opens the timeline, where the rest of it lives. A team without an event date is
 * asked for one instead.
 */
export function SeasonLine() {
  const season = useSeason((state) => state.season);
  const { team } = season;
  const box = "border-border/50 hover:bg-accent/40 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border px-3 py-2 text-sm transition-colors";

  if (isUnplanned(season)) {
    return (
      <Link href="/app/plan?tab=playbook&setup=1" data-tour="season-strip" className={box}>
        <span className="text-muted-foreground">{t.unplanned.event}:</span>
        <span>{t.unplanned.notSet}</span>
        <span className="ml-auto inline-flex items-center gap-1 font-medium">
          {t.unplanned.set}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </span>
      </Link>
    );
  }

  const phase = currentPhase(season);
  const deadline = team.event.deadlineDaysOut;
  const toEvent = deadline < 0;
  const days = toEvent ? team.event.daysOut : deadline;
  return (
    <Link href="/app/plan?tab=timeline" data-tour="season-strip" aria-label={`${fill(s.week, { week: team.week, total: team.totalWeeks })}, ${messages.playbook.phases[phase].title}. ${toEvent ? fill(s.toEvent, { days, event: team.event.name }) : fill(s.toDeadline, { days })}. ${s.timeline}`} className={box}>
      <span className="font-medium">{fill(s.week, { week: team.week, total: team.totalWeeks })}</span>
      <span className="text-muted-foreground">{messages.playbook.phases[phase].title}</span>
      <Meter value={team.week} max={team.totalWeeks} tone="brand" className="h-1 w-20" />
      <span className={cn("tabular-nums", days <= 7 ? "text-danger" : "text-foreground/85")}>{toEvent ? fill(s.toEvent, { days, event: team.event.name }) : fill(s.toDeadline, { days })}</span>
      <ArrowRight className="text-muted-foreground ml-auto size-3.5" aria-hidden="true" />
    </Link>
  );
}
