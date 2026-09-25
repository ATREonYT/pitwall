"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Mic } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { fill, messages } from "@/lib/messages";
import { clock, toPractise } from "@/lib/pitch/model";
import { useSeason } from "@/lib/season/store";
import { whenText } from "@/lib/season/when";
import { cn } from "@/lib/utils";

const t = messages.screens.today.pitch;

/**
 * The talk on Today, in one card: how the last run-through went against the limit, and the one
 * question the person looking should practise next. A talk improves only by being given, so the
 * card keeps it in view between rehearsals.
 */
export function PitchCard({ className }: { className?: string }) {
  const season = useSeason((state) => state.season);
  const [now] = useState(() => Date.now());
  const limit = season.pitch.talkLimitS;
  const last = season.rehearsals[0];
  const mine = useMemo(() => toPractise(season.questions.filter((question) => question.ownerId === season.me), now, 1)[0], [season.questions, season.me, now]);
  const anyone = useMemo(() => toPractise(season.questions, now, 1)[0], [season.questions, now]);
  const question = mine ?? anyone;
  const planned = season.talk.length > 0;
  const spare = last ? limit - last.totalS : 0;

  return (
    <Link href="/app/pitch" className={cn("bg-panel border-border/50 hover:border-border/90 group flex flex-col gap-3 rounded-xl border px-4 py-4 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50", className)}>
      <span className="flex items-center gap-2">
        <Mic className="text-muted-foreground size-3.5" aria-hidden="true" />
        <span className="col-head">{t.title}</span>
        <ArrowRight className="text-muted-foreground/0 group-hover:text-muted-foreground ml-auto size-4 transition-colors" aria-hidden="true" />
      </span>
      {!planned ? (
        <span className="text-foreground/85 text-sm text-pretty">{t.empty}</span>
      ) : (
        <>
          <span className={cn("metric-xl", last && spare < 0 ? "text-danger" : last ? "text-ok" : "text-muted-foreground")}>{last ? fill(t.last, { time: clock(last.totalS) }) : t.none}</span>
          <span className="text-muted-foreground text-xs text-pretty">
            {last ? fill(t.lastLine, { when: whenText(last.at, now).toLowerCase(), verdict: spare < 0 ? fill(t.over, { time: clock(-spare), limit: clock(limit) }) : fill(t.fits, { limit: clock(limit) }) }) : t.noneLine}
          </span>
          {question ? <span className="text-foreground/85 text-sm text-pretty">{fill(mine ? t.mine : t.team, { question: question.question })}</span> : null}
        </>
      )}
      <span className="sr-only">{t.open}</span>
    </Link>
  );
}
