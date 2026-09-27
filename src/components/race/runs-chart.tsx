"use client";

import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChartTip, type TipRow } from "@/components/charts/tip";
import { linear, niceTicks } from "@/components/charts/scale";
import { useRootScale } from "@/components/charts/use-root-scale";
import { useWidth } from "@/components/charts/use-width";
import type { VersionRuns } from "@/lib/race/derive";
import { secs } from "@/lib/race/format";
import type { TrackRun } from "@/lib/season/types";
import { cn } from "@/lib/utils";

export interface RunsChartLabels {
  title: string;
  keys: string;
  target: (time: string) => string;
  tipTitle: (run: TrackRun, version: string) => string;
  tipRows: (run: TrackRun) => TipRow[];
}

interface Dot {
  run: TrackRun;
  version: string;
  x: number;
  y: number;
  current: boolean;
}

/** Where runs sit across their column, fastest in the middle, so near-equal times sit side by side instead of on top of each other. */
const SPREAD = [0, 1, -1, 2, -2, 3, -3, 4, -4];
const DOT = 5;
/** Roughly how wide a character of the axis labels is, to know when a version's full name will not fit under it. */
const CHAR_PX = 7;
/** A ring of the surface round a label, so one that lands on a line or a dot still reads. */
const HALO = { paintOrder: "stroke", stroke: "var(--panel)", strokeWidth: 3, strokeLinejoin: "round" } as const;

/**
 * Every run as a dot in its version's column, the column's middle run as a short line, the
 * fastest labelled, and the target across the lot. Oldest version on the left, so the cloud
 * walking down towards the target line is the season's progress. Hover or tap for a run's
 * details; focus it and the arrow keys walk the runs.
 */
export function RunsChart({ versions, targetS, labels, className }: { versions: VersionRuns[]; targetS: number; labels: RunsChartLabels; className?: string }) {
  const { ref, width } = useWidth<HTMLDivElement>(640);
  const scale = useRootScale();
  const hintId = useId();
  const [active, setActive] = useState<number | null>(null);
  const columns = [...versions].reverse();
  const height = 248 * scale;
  const pad = { top: 16 * scale, right: 12 * scale, bottom: 28 * scale, left: 40 * scale };
  const times = columns.flatMap((column) => column.runs.map((run) => run.timeS));
  const lo = Math.min(...times, targetS);
  const hi = Math.max(...times, targetS);
  const margin = Math.max(0.005, (hi - lo) * 0.08);
  const ticks = niceTicks(lo - margin, hi + margin, 4);
  const y = linear([ticks[0] ?? lo, ticks[ticks.length - 1] ?? hi], [height - pad.bottom, pad.top]);
  const slot = (width - pad.left - pad.right) / Math.max(1, columns.length);
  const step = Math.min(11 * scale, slot / 9);
  const r = DOT * scale;
  // Full names while they fit, the version number alone ("v4" of "v4-front-wing") once they would touch.
  const fits = columns.every((column) => column.version.name.length * CHAR_PX * scale < slot - 8);
  const label = (name: string) => (fits ? name : (name.split("-")[0] ?? name));

  const layout = columns.map((column, index) => {
    const centre = pad.left + slot * index + slot / 2;
    const sorted = [...column.runs].sort((a, b) => a.timeS - b.timeS);
    const reach = Math.max(0, ...sorted.map((_, i) => Math.abs(SPREAD[i % SPREAD.length]!))) * step + r;
    const dots: Dot[] = sorted.map((run, i) => ({ run, version: column.version.name, x: centre + SPREAD[i % SPREAD.length]! * step, y: y(run.timeS), current: index === columns.length - 1 }));
    return { column, centre, reach, dots };
  });
  const dots = layout.flatMap((entry) => entry.dots);
  const focus = active !== null ? dots[active] : undefined;
  // Keyboard focus starts on the newest version's fastest run: what the eye goes to first.
  const newest = layout[layout.length - 1];
  const start = newest && newest.dots.length > 0 ? dots.length - newest.dots.length : dots.length > 0 ? 0 : null;

  function nearest(px: number, py: number): number | null {
    let best: number | null = null;
    let distance = 28 * scale;
    dots.forEach((dot, index) => {
      const d = Math.hypot(dot.x - px, dot.y - py);
      if (d < distance) {
        distance = d;
        best = index;
      }
    });
    return best;
  }

  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setActive(nearest(event.clientX - box.left, event.clientY - box.top));
  }

  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if (dots.length === 0) return;
    const at = active ?? dots.length - 1;
    const moves: Record<string, number> = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: dots.length - 1 };
    if (event.key === "Escape") return setActive(null);
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive(Math.max(0, Math.min(dots.length - 1, moves[event.key]!)));
  }

  return (
    <div
      ref={ref}
      tabIndex={0}
      role="group"
      aria-label={labels.title}
      aria-describedby={hintId}
      onPointerMove={point}
      onPointerDown={point}
      onPointerLeave={() => setActive(null)}
      onKeyDown={keys}
      onFocus={(event) => (event.currentTarget.matches(":focus-visible") ? setActive((value) => value ?? start) : undefined)}
      onBlur={() => setActive(null)}
      className={cn("focus-visible:ring-ring/50 relative w-full min-w-0 rounded-lg outline-none select-none focus-visible:ring-2", className)}
    >
      <span id={hintId} className="sr-only">
        {labels.keys}
      </span>
      <svg width={width} height={height} role="img" aria-label={labels.title} className="block overflow-visible">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} className="stroke-hairline" />
            <text x={pad.left - 8 * scale} y={y(tick)} dy="0.35em" textAnchor="end" className="fill-muted-foreground font-mono text-[0.6875rem]">
              {tick.toFixed(2)}
            </text>
          </g>
        ))}

        <g>
          <line x1={pad.left} x2={width - pad.right} y1={y(targetS)} y2={y(targetS)} className="stroke-muted-foreground" strokeWidth={1.25} strokeDasharray="5 4" />
          <text x={pad.left + 6 * scale} y={y(targetS) - 6 * scale} style={HALO} className="fill-muted-foreground font-mono text-[0.6875rem]">
            {labels.target(secs(targetS))}
          </text>
        </g>

        {layout.map(({ column, centre, reach, dots: columnDots }, index) => {
          const current = index === layout.length - 1;
          const best = columnDots[0];
          return (
            <g key={column.version.id}>
              {columnDots.length > 0 ? <line x1={centre - reach - 4 * scale} x2={centre + reach + 4 * scale} y1={y(column.medianS)} y2={y(column.medianS)} className="stroke-muted-foreground" strokeWidth={2} strokeLinecap="round" opacity={current ? 0.9 : 0.5} /> : null}
              {columnDots.map((dot) => (
                <circle key={dot.run.id} cx={dot.x} cy={dot.y} r={r} style={{ fill: "var(--brand)", stroke: "var(--panel)" }} strokeWidth={2} opacity={current ? 1 : 0.45} />
              ))}
              {best ? (
                // Under the fastest dot, which is always the lowest in its column, so it never meets a neighbour.
                <text x={best.x} y={best.y + r + 11 * scale} textAnchor="middle" style={HALO} className={cn("font-mono text-[0.6875rem] font-medium", current ? "fill-foreground" : "fill-muted-foreground")}>
                  {secs(best.run.timeS)}
                </text>
              ) : null}
              <text x={centre} y={height - 8 * scale} textAnchor="middle" className={cn("font-mono text-[0.75rem]", current ? "fill-foreground font-medium" : "fill-muted-foreground")}>
                {label(column.version.name)}
              </text>
            </g>
          );
        })}

        {focus ? <circle cx={focus.x} cy={focus.y} r={r + 3.5 * scale} fill="none" className="stroke-foreground" strokeWidth={1.5} /> : null}
      </svg>
      {focus ? <ChartTip x={focus.x} y={focus.y} width={width} title={labels.tipTitle(focus.run, focus.version)} rows={labels.tipRows(focus.run)} footer={focus.run.note || undefined} /> : null}
    </div>
  );
}
