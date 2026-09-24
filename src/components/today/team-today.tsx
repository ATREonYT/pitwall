"use client";

import { useMemo } from "react";
import { useNow } from "@/components/build/use-now";
import { Button } from "@/components/ui/button";
import { EmptyRow, Row, Section } from "@/components/workspace/row";
import { Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { teamDay } from "@/lib/season/catchup";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";

const t = messages.screens.today.team;

/**
 * The stand-up nobody has to hold: who is on the car now and what they mean to have done, what
 * was parked since yesterday with the next step left for whoever picks it up, and who is stuck.
 * Stuck comes first, because clearing what people are stuck on is what moves a team.
 */
export function TeamToday() {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const now = useNow();
  const day = useMemo(() => teamDay(season, season.me), [season]);
  const name = (id: string | null) => (id ? (memberById(season, id)?.name ?? "?") : "");
  const partName = (id: string | null) => season.build.parts.find((part) => part.id === id)?.name ?? "";
  const empty = day.now.length === 0 && day.parked.length === 0 && day.stuck.length === 0;

  return (
    <Section label={t.title} count={day.now.length || undefined}>
      {empty ? <EmptyRow>{t.quiet}</EmptyRow> : null}
      {day.stuck.map((part) => (
        <Row
          key={`stuck-${part.id}`}
          wrap
          leading={<span className="bg-warn size-1.5 rounded-full" aria-hidden="true" />}
          title={part.ownerId ? fill(t.stuck, { name: name(part.ownerId), part: part.name }) : fill(t.stuckNobody, { part: part.name })}
          meta={part.stuck}
          trailing={
            <Button size="xs" variant="outline" onClick={() => open({ kind: "part", id: part.id })}>
              {t.help}
            </Button>
          }
        />
      ))}
      {day.now.map((session) => (
        <Row
          key={`now-${session.memberId}`}
          leading={<span className="bg-ok size-1.5 rounded-full" aria-hidden="true" />}
          title={session.partId ? fill(t.now, { name: name(session.memberId), part: partName(session.partId) }) : fill(t.nowCar, { name: name(session.memberId) })}
          meta={session.goal ? fill(t.nowMeta, { goal: session.goal }) : undefined}
          trailing={
            <>
              {now !== null ? <span className="num text-muted-foreground text-xs">{fill(t.minutes, { minutes: Math.max(0, Math.round((now - session.startedAt) / 60_000)) })}</span> : null}
              <Who name={name(session.memberId)} />
            </>
          }
          onClick={session.partId ? () => open({ kind: "part", id: session.partId! }) : undefined}
        />
      ))}
      {day.parked.map(({ entry, part }) => (
        <Row
          key={`parked-${entry.id}`}
          leading={<span className="bg-muted-foreground/40 size-1.5 rounded-full" aria-hidden="true" />}
          title={part ? fill(t.parked, { name: name(entry.memberId), part: part.name }) : fill(t.parkedCar, { name: name(entry.memberId) })}
          meta={part?.next ? fill(t.parkedNext, { next: part.next }) : entry.text}
          trailing={<span className="text-muted-foreground text-xs">{entry.daysAgo === 0 ? t.parkedToday : t.parkedYesterday}</span>}
          onClick={part ? () => open({ kind: "part", id: part.id }) : undefined}
        />
      ))}
    </Section>
  );
}
