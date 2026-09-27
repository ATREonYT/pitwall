"use client";

import { ArrowRight } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { fill, messages } from "@/lib/messages";
import { raceSummary } from "@/lib/race/derive";
import { secs } from "@/lib/race/format";
import { useSeason } from "@/lib/season/store";
import { cn } from "@/lib/utils";

const t = messages.screens.today.pulse;

/**
 * The race in one line, under the season's: the version on the car, its best, the time still to
 * find and where most of it is. It is why the day's jobs matter, so its number is the one thing
 * on Today in SubOne's cobalt. With no runs yet it says so, and where to log one.
 */
export function RacePulse({ className }: { className?: string }) {
  const season = useSeason((state) => state.season);
  const summary = raceSummary(season);
  const current = summary.current;
  if (!current) return null;
  const box = cn("border-border/50 hover:bg-accent/40 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border px-3 py-2 text-sm transition-colors", className);

  if (current.runs.length === 0) {
    return (
      <Link href="/app/race" className={box} data-tour="race-pulse">
        <span className="font-medium">{current.version.id}</span>
        <span className="text-muted-foreground">{fill(t.none, { version: current.version.id })}</span>
        <span className="ml-auto inline-flex items-center gap-1 font-medium">
          {t.log}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </span>
      </Link>
    );
  }

  const gap = Math.abs(summary.gapS);
  const lever = summary.gapS > 0 ? summary.levers[0] : undefined;
  const parts = [current.version.id, fill(t.best, { time: secs(current.bestS) }), summary.gapS > 0 ? fill(t.toFind, { gap: secs(gap) }) : fill(t.under, { gap: secs(gap) }), lever ? fill(t.biggest, { lever: t.levers[lever.key] }) : null].filter(Boolean);
  return (
    <Link href="/app/race" aria-label={`${t.label}: ${parts.join(", ")}. ${t.open}`} className={box} data-tour="race-pulse">
      <span className="font-medium">{current.version.id}</span>
      <span className="text-muted-foreground tabular-nums">{fill(t.best, { time: secs(current.bestS) })}</span>
      <span className={cn("font-medium tabular-nums", summary.gapS > 0 ? "text-cobalt" : "text-ok")}>{summary.gapS > 0 ? fill(t.toFind, { gap: secs(gap) }) : fill(t.under, { gap: secs(gap) })}</span>
      {lever ? <span className="text-muted-foreground">{fill(t.biggest, { lever: t.levers[lever.key] })}</span> : null}
      <ArrowRight className="text-muted-foreground ml-auto size-3.5" aria-hidden="true" />
    </Link>
  );
}
