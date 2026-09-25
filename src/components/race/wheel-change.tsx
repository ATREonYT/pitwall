"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyRow, Row, Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { whenText } from "@/lib/season/when";
import { cn } from "@/lib/utils";

const t = messages.screens.race.wheel;
/** The challenge's limit: one wheel off and on inside a minute. */
const LIMIT_S = 60;

/**
 * The wheel change against the clock: start as the first hand touches the car, stop when the
 * wheel is back on and spins. Every attempt is kept, so a pit crew can see itself get quicker.
 */
export function WheelChangeSection() {
  const season = useSeason((state) => state.season);
  const logWheelChange = useSeason((state) => state.logWheelChange);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startedAt === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  const changes = season.wheelChanges;
  const best = changes.length ? Math.min(...changes.map((change) => change.seconds)) : null;
  const elapsed = startedAt === null ? 0 : (now - startedAt) / 1000;
  const name = (id: string) => memberById(season, id)?.name ?? "";

  return (
    <Section label={t.title} count={changes.length}>
      <div className="flex flex-col gap-3 px-2 pt-1 pb-2">
        <p className="text-muted-foreground text-xs text-pretty">{t.note}</p>
        {startedAt !== null ? (
          <div className="bg-accent/40 flex items-center justify-between gap-3 rounded-xl px-3 py-3" aria-live="polite">
            <span className="flex flex-col">
              <span className="col-head">{t.running}</span>
              <span className={cn("num text-3xl font-semibold", elapsed > LIMIT_S && "text-danger")}>{elapsed.toFixed(1)} s</span>
            </span>
            <span className="flex gap-1.5">
              <Button
                size="sm"
                onClick={() => {
                  const seconds = (Date.now() - startedAt) / 1000;
                  setStartedAt(null);
                  logWheelChange(seconds);
                  toast.success(fill(t.saved, { time: `${seconds.toFixed(1)} s`, name: name(season.me) }));
                }}
              >
                {t.stop}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setStartedAt(null)}>
                {t.discard}
              </Button>
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const at = Date.now();
                setNow(at);
                setStartedAt(at);
              }}
            >
              {t.start}
            </Button>
            {best !== null ? (
              <span className="text-muted-foreground text-xs">
                {t.best} <span className={cn("num font-medium", best <= LIMIT_S ? "text-ok" : "text-foreground")}>{best.toFixed(1)} s</span>
              </span>
            ) : null}
          </div>
        )}
      </div>
      {changes.length === 0 ? <EmptyRow>{t.none}</EmptyRow> : null}
      {changes.slice(0, 5).map((change) => (
        <Row
          key={change.id}
          leading={<Who name={name(change.memberId)} />}
          title={`${change.seconds.toFixed(1)} s`}
          meta={`${name(change.memberId)} · ${whenText(change.at)}`}
          trailing={<Pill tone={change.seconds <= LIMIT_S ? "ok" : "warn"}>{change.seconds <= LIMIT_S ? t.under : t.over}</Pill>}
        />
      ))}
    </Section>
  );
}
