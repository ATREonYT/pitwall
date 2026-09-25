"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { StageTrack } from "@/components/build/stage-track";
import { TipList } from "@/components/build/tip-list";
import { useNow } from "@/components/build/use-now";
import { Button } from "@/components/ui/button";
import { partsFor } from "@/lib/build/model";
import { tipOfTheDay } from "@/lib/build/tips";
import { fill, messages } from "@/lib/messages";
import { LONG_SESSION_MIN } from "@/lib/season/catchup";
import { todayDate } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const s = messages.build.session;
const b = messages.build;

/**
 * The car on Today, for one person: the stint they are in the middle of, or the part of theirs
 * furthest behind with a box to say what they will have done by the end of this session (a plan
 * that small is the one people keep). Parking the stint asks for the next step, which is the note
 * the next person reads. A tip for the part sits underneath, a different one each day.
 *
 * Compact, as Today shows it beside the next move, it keeps to the part and one button: the box
 * for the goal opens when the session is started, the tip stays with the part, and someone with
 * no part of their own sees nothing rather than an empty card.
 */
export function WorkCard({ className, compact = false }: { className?: string; compact?: boolean }) {
  const season = useSeason((state) => state.season);
  const startSession = useSeason((state) => state.startSession);
  const endSession = useSeason((state) => state.endSession);
  const open = useUi((state) => state.open);
  const now = useNow();
  const mine = partsFor(season.build.parts, season.me);
  const session = season.sessions.find((entry) => entry.memberId === season.me);
  const [chosen, setChosen] = useState(mine[0]?.id ?? "");
  const [goal, setGoal] = useState("");
  const [composing, setComposing] = useState(!compact);
  const part = season.build.parts.find((entry) => entry.id === (session ? session.partId : chosen)) ?? mine[0];
  const day = Math.floor(todayDate(season).getTime() / 86_400_000);
  const tip = compact ? undefined : tipOfTheDay(part ? [part] : mine, day);
  const minutes = session && now !== null ? Math.max(0, Math.round((now - session.startedAt) / 60_000)) : null;

  if (compact && !session && !part) return null;

  return (
    <section className={cn("bg-panel border-border/50 flex flex-col rounded-xl border px-4", compact && !composing && !session ? "gap-1.5 py-3" : "gap-3 py-4", className)} aria-labelledby="work-card-title">
      <div className="flex items-center gap-2">
        <h2 id="work-card-title" className="col-head">
          {session ? s.now : s.yourPart}
        </h2>
        {minutes !== null ? <span className="num text-muted-foreground ml-auto text-xs">{fill(s.since, { minutes })}</span> : null}
      </div>

      {session ? (
        <>
          <div className="flex flex-col gap-1">
            <span className="text-[0.9375rem] font-medium">{part ? part.name : s.title}</span>
            {session.goal ? <span className="text-muted-foreground text-sm text-pretty">{fill(s.by, { goal: session.goal })}</span> : null}
            {minutes !== null && minutes >= LONG_SESSION_MIN ? <span className="text-warn text-xs text-pretty">{fill(s.longRunning, { hours: Math.floor(minutes / 60) })}</span> : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => open({ kind: "log", partId: session.partId ?? undefined, park: true })}>
              {s.park}
            </Button>
            <Button size="sm" variant="ghost" onClick={endSession}>
              {s.stop}
            </Button>
          </div>
        </>
      ) : part && compact && !composing ? (
        // One row until a session is started: the part, where it stands, and the two things to do.
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button type="button" onClick={() => open({ kind: "part", id: part.id })} className="hover:bg-accent/50 -mx-2 flex min-w-0 flex-1 basis-60 items-center gap-3 rounded-lg px-2 py-1 text-left transition-colors">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[0.9375rem] font-medium">{part.name}</span>
              <span className="text-muted-foreground truncate text-xs">{part.next || b.noNext}</span>
            </span>
            <StageTrack part={part} />
          </button>
          <span className="flex items-center gap-3">
            <Button size="sm" variant="outline" onClick={() => setComposing(true)}>
              {s.start}
            </Button>
            <button type="button" onClick={() => open({ kind: "log", partId: part.id })} className="text-foreground/80 hover:text-foreground text-xs underline-offset-4 hover:underline">
              {s.log}
            </button>
          </span>
        </div>
      ) : part ? (
        <>
          <button type="button" onClick={() => open({ kind: "part", id: part.id })} className="hover:bg-accent/50 -mx-2 flex flex-col gap-1.5 rounded-lg px-2 py-1.5 text-left transition-colors">
            <span className="flex items-center gap-3">
              <span className="min-w-0 flex-1 truncate text-[0.9375rem] font-medium">{part.name}</span>
              <StageTrack part={part} />
            </span>
            <span className="text-muted-foreground text-sm text-pretty">{part.next || b.noNext}</span>
          </button>
          {composing ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              startSession({ partId: part.id, goal: goal.trim() || part.next });
              setGoal("");
            }}
          >
            {mine.length > 1 ? (
              <select value={part.id} onChange={(event) => setChosen(event.target.value)} aria-label={b.log.part} className="focus-visible:border-foreground/40 h-9 rounded-md border bg-transparent px-2 text-sm outline-none">
                {mine.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            ) : null}
            <label className="flex flex-col gap-1.5 text-xs">
              <span className="text-muted-foreground">{s.goal}</span>
              <span className="flex gap-2">
                <input value={goal} onChange={(event) => setGoal(event.target.value)} placeholder={part.next || s.goalPlaceholder} className="focus-visible:border-foreground/40 h-9 min-w-0 flex-1 rounded-md border bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground/60" />
                <Button type="submit" size="sm" className="h-9">
                  {s.start}
                </Button>
              </span>
            </label>
          </form>
          ) : null}
          <button type="button" onClick={() => open({ kind: "log", partId: part.id })} className="text-foreground/80 hover:text-foreground w-fit text-xs underline-offset-4 hover:underline">
            {s.log}
          </button>
        </>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-muted-foreground text-sm">{s.noParts}</p>
          <Link href="/app/car" className="text-foreground flex w-fit items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline">
            {s.openBuild}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {tip ? (
        <div className="border-hairline flex flex-col gap-2 border-t pt-3">
          <span className="col-head">{messages.tips.today}</span>
          <TipList tips={[tip]} />
        </div>
      ) : null}
    </section>
  );
}

/** Who is working on the car right now, and on what, for anyone deciding where to help. */
export function WorkingNow() {
  const season = useSeason((state) => state.season);
  const now = useNow();
  const nameOf = (id: string) => season.members.find((member) => member.id === id)?.name ?? "";
  if (season.sessions.length === 0) return <p className="text-muted-foreground px-2 py-2 text-sm">{s.none}</p>;
  return (
    <ul className="flex flex-col gap-3 px-2 py-2">
      {season.sessions.map((session) => {
        const part = season.build.parts.find((entry) => entry.id === session.partId);
        const minutes = now !== null ? Math.max(0, Math.round((now - session.startedAt) / 60_000)) : null;
        return (
          <li key={session.memberId} className="flex flex-col gap-0.5">
            <span className="flex items-baseline gap-2 text-[0.8125rem] font-medium">
              {part ? fill(s.on, { name: nameOf(session.memberId), part: part.name }) : fill(s.onCar, { name: nameOf(session.memberId) })}
              {minutes !== null ? <span className="num text-muted-foreground ml-auto text-[0.6875rem] font-normal">{fill(s.since, { minutes })}</span> : null}
            </span>
            {session.goal ? <span className="text-muted-foreground text-xs text-pretty">{fill(s.by, { goal: session.goal })}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}
