"use client";

import { useMemo } from "react";
import { ArrowRight, Timer } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { fill, messages } from "@/lib/messages";
import { raceSummary } from "@/lib/race/derive";
import { secs } from "@/lib/race/format";
import { useSeason } from "@/lib/season/store";
import { cn } from "@/lib/utils";

const t = messages.screens.today.race;
const r = messages.screens.race;

/**
 * Race time on Today, in one card: what is still to find against the target, and the single
 * change worth the most, so the number the season is about is never more than a glance away.
 */
export function RaceCard({ className }: { className?: string }) {
  const season = useSeason((state) => state.season);
  const summary = useMemo(() => raceSummary(season), [season]);
  const { current } = summary;
  if (!current) return null;
  const top = summary.levers[0];
  const swap = summary.bestStarter && summary.startSavingS > (top?.savingS ?? 0) ? summary.bestStarter : null;
  const next = swap ? fill(r.levers.starter.short, { name: swap.name }) : top ? r.levers[top.key].short : null;
  const gap = summary.gapS;

  return (
    <Link href="/app/race" className={cn("bg-panel border-border/50 hover:border-border/90 group flex flex-col gap-3 rounded-xl border px-4 py-4 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50", className)}>
      <span className="flex items-center gap-2">
        <Timer className="text-muted-foreground size-3.5" aria-hidden="true" />
        <span className="col-head">{t.title}</span>
        <ArrowRight className="text-muted-foreground/0 group-hover:text-muted-foreground ml-auto size-4 transition-colors" aria-hidden="true" />
      </span>
      <span className={cn("metric-xl", gap <= 0 && "text-ok")}>{fill(gap > 0 ? t.toFind : t.under, { gap: secs(Math.abs(gap)) })}</span>
      <span className="num text-muted-foreground text-xs">{fill(t.line, { best: secs(current.bestS), version: current.version.name, target: secs(summary.targetS) })}</span>
      {next ? <span className="text-foreground/85 text-sm text-pretty">{fill(t.next, { lever: next })}</span> : null}
      <span className="sr-only">{t.open}</span>
    </Link>
  );
}
