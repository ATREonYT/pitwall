"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, MessageSquare } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { useNow } from "@/components/build/use-now";
import { Button } from "@/components/ui/button";
import { Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { catchUp, teamDay } from "@/lib/season/catchup";
import { memberById, unreadTotal } from "@/lib/season/derive";
import { markSeen, visitSince } from "@/lib/season/seen";
import { useSeason } from "@/lib/season/store";
import type { ActivityEntry } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { whenText } from "@/lib/season/when";
import { cn } from "@/lib/utils";

const c = messages.screens.today.catchUp;
const f = messages.screens.today.feed;
const DAY = 86_400_000;
/** Lines shown before "show more": enough to catch up, few enough to read standing up. */
const SHOWN = 4;
/** People on the car listed at the top, before the changes. */
const LIVE = 2;

/**
 * The team in one feed: who is on the car right now, then what the rest of the team did since
 * this person was last here, with what touches their own work first. With nothing new it shows
 * the latest few instead, so the card is never a blank box. The last visit is remembered in this
 * browser only; there are no counts to keep up and nothing to lose by missing a day.
 */
export function TeamFeed({ className }: { className?: string }) {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const clock = useNow();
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

  const live = useMemo(() => teamDay(season, season.me).now.slice(0, LIVE), [season]);
  const result = useMemo(() => (since === null ? null : catchUp(season, season.me, since)), [season, since]);
  const fresh = result !== null && result.total > 0;
  const recent = useMemo(() => season.activity.filter((entry) => entry.byId !== season.me).slice(0, SHOWN), [season]);
  const forMe = fresh ? result.forMe : [];
  const others = fresh ? result.others : recent;
  const room = Math.max(1, SHOWN - live.length);
  const rest = all ? others : others.slice(0, Math.max(0, room - forMe.length));
  const hidden = others.length - rest.length;
  const unread = unreadTotal(season);
  const names = fresh ? result.people.map((id) => memberById(season, id)?.name ?? "?") : [];
  const people = new Intl.ListFormat("en-GB", { type: "conjunction" }).format(names);
  const name = (id: string) => memberById(season, id)?.name ?? "?";
  const partName = (id: string | null) => season.build.parts.find((part) => part.id === id)?.name ?? "";

  const line = (entry: ActivityEntry, mine: boolean) => {
    const who = name(entry.byId);
    const target = entry.link?.type === "task" || entry.link?.type === "part" ? entry.link : null;
    const when = entry.at && now !== null ? whenText(entry.at, now) : entry.when;
    const body = (
      <>
        <Who name={who} className="size-6 shrink-0 text-[0.5625rem]" />
        <span className={cn("min-w-0 flex-1 text-[0.8125rem] leading-snug text-pretty", mine && "font-medium")}>{entry.text}</span>
        <span className="num text-muted-foreground/80 shrink-0 text-[0.625rem]">{when}</span>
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
    <section className={cn("bg-panel border-border/50 flex flex-col gap-3 rounded-xl border px-4 py-4", className)} aria-labelledby="team-feed-title">
      <div className="flex items-baseline gap-2">
        <h2 id="team-feed-title" className="col-head">
          {fresh ? c.title : f.recent}
        </h2>
        {fresh && since !== null && now !== null ? <span className="text-muted-foreground ml-auto text-xs">{whenText(since, now)}</span> : null}
      </div>

      {live.length > 0 ? (
        <ul className="flex flex-col" aria-label={f.live}>
          {live.map((session) => (
            <li key={session.memberId}>
              <button type="button" onClick={session.partId ? () => open({ kind: "part", id: session.partId! }) : undefined} disabled={!session.partId} className="row-item hover:bg-accent/50 flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left disabled:hover:bg-transparent">
                <span className="relative flex size-6 shrink-0 items-center justify-center">
                  <Who name={name(session.memberId)} className="size-6 text-[0.5625rem]" />
                  <span className="bg-ok ring-panel absolute -right-0.5 -bottom-0.5 size-2 rounded-full ring-2" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 truncate text-[0.8125rem]">{session.partId ? fill(f.now, { name: name(session.memberId), part: partName(session.partId) }) : fill(f.nowCar, { name: name(session.memberId) })}</span>
                {clock !== null ? <span className="num text-muted-foreground/80 shrink-0 text-[0.625rem]">{fill(f.minutes, { minutes: Math.max(0, Math.round((clock - session.startedAt) / 60_000)) })}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {fresh ? <p className="text-sm text-pretty">{fill(result.total === 1 ? c.summaryOne : c.summary, { people, count: result.total })}</p> : null}
      {forMe.length > 0 ? (
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground px-2 text-[0.6875rem] font-medium">{c.forYou}</span>
          <ul className="flex flex-col">{forMe.map((entry) => line(entry, true))}</ul>
        </div>
      ) : null}
      {rest.length > 0 ? (
        <div className="flex flex-col gap-1">
          {forMe.length > 0 ? <span className="text-muted-foreground px-2 text-[0.6875rem] font-medium">{c.rest}</span> : null}
          <ul className="flex flex-col">{rest.map((entry) => line(entry, false))}</ul>
        </div>
      ) : null}
      {!fresh && recent.length === 0 && live.length === 0 ? <p className="text-muted-foreground text-sm">{f.quiet}</p> : null}

      {hidden > 0 || all || unread > 0 || fresh ? (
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
          {fresh ? (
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
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
