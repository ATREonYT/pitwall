"use client";

import { useMemo, useState } from "react";
import { ProNote } from "@/components/billing/pro-note";
import { PlanIt } from "@/components/race/plan-it";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/workspace/row";
import { useGate } from "@/lib/billing/store";
import { fill, messages } from "@/lib/messages";
import type { RaceSummary } from "@/lib/race/derive";
import { secs } from "@/lib/race/format";
import { whatIf, whatIfRanges, type WhatIfChange } from "@/lib/race/whatif";
import { cn } from "@/lib/utils";

const t = messages.screens.race.whatIf;

/**
 * What if: the car's mass, drag and rolling friction as three controls, and the race time the
 * model fitted to the team's own runs gives for them, next to the car as it is. It is how a team
 * decides whether a gram or a tenth of drag is worth a week before spending the week. On Free
 * the section says what it would do; the change worth most is still ranked above it.
 */
export function WhatIf({ summary }: { summary: RaceSummary }) {
  const gate = useGate("whatIf");
  const current = summary.current;
  const base = useMemo<WhatIfChange | null>(() => (current ? { massG: current.version.massG, dragN: current.version.dragN, friction: summary.calibration.friction } : null), [current, summary.calibration.friction]);
  const [change, setChange] = useState<WhatIfChange | null>(null);
  if (!current || !base) return null;
  if (!gate.open) {
    return (
      <Section label={t.title}>
        <ProNote feature="whatIf" compact className="m-1" />
      </Section>
    );
  }
  const now = change ?? base;
  const car = { massG: current.version.massG, dragN: current.version.dragN };
  const result = whatIf(car, summary.calibration, now, summary.minMassG);
  const ranges = whatIfRanges(car, summary.minMassG);
  const version = current.version.name;
  const delta = Math.round(result.deltaS * 1000) / 1000;
  const set = (key: keyof WhatIfChange) => (value: number) => setChange({ ...now, [key]: value });
  const changed = now.massG !== base.massG || now.dragN !== base.dragN || now.friction !== base.friction;
  return (
    <Section
      label={t.title}
      action={
        changed ? (
          <Button variant="ghost" size="xs" onClick={() => setChange(null)}>
            {fill(t.reset, { version })}
          </Button>
        ) : null
      }
    >
      <div className="flex flex-col gap-4 px-2 pt-1 pb-3">
        <p className="text-muted-foreground text-xs text-pretty">{t.note}</p>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-3">
            <Control label={t.mass} unit="g" value={now.massG} range={ranges.massG} digits={1} onChange={set("massG")} />
            <Control label={t.drag} unit="N" value={now.dragN} range={ranges.dragN} digits={3} onChange={set("dragN")} />
            <Control label={t.friction} unit="" value={now.friction} range={ranges.friction} digits={3} onChange={set("friction")} />
          </div>
          <div className="bg-accent/40 flex flex-col justify-center gap-1.5 rounded-xl px-4 py-3">
            <span className="col-head">{t.time}</span>
            <span className="metric flex items-baseline gap-1.5">
              {secs(result.timeS)}
              <span className="text-muted-foreground text-xs font-normal">s</span>
            </span>
            <span className={cn("text-sm font-medium", delta < 0 ? "text-ok" : delta > 0 ? "text-danger" : "text-muted-foreground")} aria-live="polite">
              {delta < 0 ? fill(t.faster, { delta: secs(-delta), version }) : delta > 0 ? fill(t.slower, { delta: secs(delta), version }) : fill(t.same, { version })}
            </span>
            <span className="text-muted-foreground text-xs">{fill(t.top, { speed: result.topSpeedMs.toFixed(1) })}</span>
            {result.underMass && summary.minMassG !== null ? <span className="text-warn text-xs text-pretty">{fill(t.underMass, { limit: summary.minMassG.toFixed(1) })}</span> : null}
            {changed && delta < 0 && !result.underMass ? (
              <span className="mt-1">
                <PlanIt title={fill(t.task, { version, mass: now.massG.toFixed(1), drag: now.dragN.toFixed(3) })} role="design" />
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </Section>
  );
}

function Control({ label, unit, value, range, digits, onChange }: { label: string; unit: string; value: number; range: { min: number; max: number; step: number }; digits: number; onChange: (value: number) => void }) {
  const id = `what-if-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="num text-foreground text-xs font-medium">
          {value.toFixed(digits)}
          {unit ? ` ${unit}` : ""}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={range.min}
        max={range.max}
        step={range.step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="accent-brand h-1.5 w-full cursor-pointer"
      />
    </div>
  );
}
