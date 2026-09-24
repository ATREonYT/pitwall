"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, MessageSquare } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { Button } from "@/components/ui/button";
import { Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { catchUp } from "@/lib/season/catchup";
import { unreadTotal } from "@/lib/season/derive";
import { markSeen, visitSince } from "@/lib/season/seen";
import { useSeason } from "@/lib/season/store";
import type { ActivityEntry } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { whenText } from "@/lib/season/when";
import { cn } from "@/lib/utils";

const c = messages.screens.today.catchUp;
const DAY = 86_400_000;
/** Lines shown before "show more": enough to catch up, few enough to read standing up. */
const SHOWN = 4;

/**
 * Since you were last here: what the rest of the team did while you were away, with what touches
 * your own work first. It reads the trail the team already leaves, remembers the last visit in
 * this browser only, and goes away once read. No counts to keep up, nothing to lose by missing a day.
 */
export function CatchUpCard({ className }: { className?: string }) {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const scope = `${season.team.id}:${season.me}`;
  const [since, setSince] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [all, setAll] = useState(false);

  const today = season.team.today;
  // Read in the browser only: the server has no idea when this person was last here.
  useEffect(() => {
    const moment = Date.now();
    setNow(moment);
    setSince(visitSince(scope, moment, new Date(`${today}T00:00:00Z`).getTime() - DAY));
  }, [scope, today]);

  const result = useMemo(() => (since === null ? null : catchUp(season, season.me, since)), [season, since]);
  if (!result || since === null || now === null || result.total === 0) return null;

  const names = result.people.map((id) => season.members.find((member) => member.id === id)?.name ?? "?");
  const people = new Intl.ListFormat("en-GB", { type: "conjunction" }).format(names);
  const unread = unreadTotal(season);
  const rest = all ? result.others : result.others.slice(0, Math.max(0, SHOWN - result.forMe.length));
  const hidden = result.others.length - rest.length;

  const line = (entry: ActivityEntry, mine: boolean) => {
    const who = season.members.find((member) => member.id === entry.byId)?.name ?? "?";
    const target = entry.link?.type === "task" ? entry.link : entry.link?.type === "part" ? entry.link : null;
    const body = (
      <>
        <Who name={who} className="size-6 shrink-0 text-[0.5625rem]" />
        <span className={cn("min-w-0 flex-1 text-[0.8125rem] leading-snug text-pretty", mine && "font-medium")}>{entry.text}</span>
        <span className="num text-muted-foreground/80 shrink-0 text-[0.625rem]">{whenText(entry.at ?? now, now)}</span>
      </>
    );
    return (
      <li key={entry.id}>
        {target ? (
          <button type="button" onClick={() => open(target.type === "task" ? { kind: "task", id: target.id } : { kind: "part", id: target.id })} className="row-item hover:bg-accent/50 flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left">
            {body}
          </button>
        ) : (
          <span className="flex items-center gap-2.5 px-2 py-1.5">{body}</span>
        )}
      </li>
    );
  };

  return (
    <section className={cn("bg-panel border-border/50 flex flex-col gap-3 rounded-xl border px-4 py-4", className)} aria-labelledby="catch-up-title">
      <div className="flex items-baseline gap-2">
        <h2 id="catch-up-title" className="col-head">
          {c.title}
        </h2>
        <span className="text-muted-foreground ml-auto text-xs">{whenText(since, now)}</span>
      </div>
      <p className="text-sm text-pretty">{fill(result.total === 1 ? c.summaryOne : c.summary, { people, count: result.total })}</p>
      {result.forMe.length > 0 ? (
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground px-2 text-[0.6875rem] font-medium">{c.forYou}</span>
          <ul className="flex flex-col">{result.forMe.map((entry) => line(entry, true))}</ul>
        </div>
      ) : null}
      {rest.length > 0 ? (
        <div className="flex flex-col gap-1">
          {result.forMe.length > 0 ? <span className="text-muted-foreground px-2 text-[0.6875rem] font-medium">{c.rest}</span> : null}
          <ul className="flex flex-col">{rest.map((entry) => line(entry, false))}</ul>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {hidden > 0 || all ? (
          <Button size="xs" variant="ghost" onClick={() => setAll((value) => !value)} aria-expanded={all}>
            {all ? c.fewer : fill(c.more, { count: hidden })}
          </Button>
        ) : null}
        {unread > 0 ? (
          <Button size="xs" variant="ghost" asChild>
            <Link href="/app/chat">
              <MessageSquare />
              {unread === 1 ? c.unreadOne : fill(c.unread, { count: unread })}
              <ArrowRight />
            </Link>
          </Button>
        ) : null}
        <Button
          size="xs"
          variant="outline"
          className="ml-auto"
          onClick={() => {
            const moment = Date.now();
            markSeen(scope, moment);
            setSince(moment);
          }}
        >
          {c.done}
        </Button>
      </div>
    </section>
  );
}
