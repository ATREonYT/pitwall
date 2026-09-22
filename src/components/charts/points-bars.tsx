"use client";

import { useState } from "react";
import { PLANNED_FILL } from "@/components/charts/fit-columns";
import { ChartTip } from "@/components/charts/tip";
import { useWidth } from "@/components/charts/use-width";
import { cn } from "@/lib/utils";

export interface PointsRow {
  key: string;
  label: string;
  points: number;
  total: number;
  done: number;
  planned: number;
}

/** The unfilled track: what is not planned yet. A meter's remainder, not a mark of its own. */
const TRACK = "color-mix(in oklab, var(--foreground) 9%, var(--panel))";
const BAR = 10;
const GAP = 2;

/** A bar part with square ends, or a 4px rounded end when it is the end of the bar. */
function part(x: number, width: number, round: boolean): string {
  const r = round ? Math.min(4, width / 2, BAR / 2) : 0;
  return `M${x} 0 H${x + width - r} Q${x + width} 0 ${x + width} ${r} V${BAR - r} Q${x + width} ${BAR} ${x + width - r} ${BAR} H${x} Z`;
}

/**
 * Where the points are, and how covered each area is. A bar's length is the points its area
 * carries; it fills with the share of the area's steps done, then planned, over a track for the
 * rest, the parts 2px apart. Every number is also in the row's words, so nothing has to be
 * hovered to be read.
 */
export function PointsBars({ rows, labels, selected, onSelect, className }: { rows: PointsRow[]; labels: { done: string; planned: string; missing: string; points: (points: number) => string; steps: (row: PointsRow) => string; note?: string }; selected?: string | null; onSelect?: (key: string) => void; className?: string }) {
  const { ref, width } = useWidth<HTMLDivElement>(560);
  const [hover, setHover] = useState<string | null>(null);
  const wide = width >= 560;
  const labelWidth = wide ? Math.min(240, width * 0.36) : 0;
  const endLabel = 60;
  const barMax = Math.max(40, width - labelWidth - endLabel - 28);
  const most = Math.max(1, ...rows.map((row) => row.points));

  return (
    <div ref={ref} className={cn("relative flex w-full min-w-0 flex-col gap-1", className)}>
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 px-2 pb-1 text-[0.6875rem]">
        <span className="flex items-center gap-1.5">
          <span className="bg-brand inline-block size-2.5 rounded-[3px]" aria-hidden="true" />
          {labels.done}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-[3px]" style={{ background: PLANNED_FILL }} aria-hidden="true" />
          {labels.planned}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-[3px]" style={{ background: TRACK }} aria-hidden="true" />
          {labels.missing}
        </span>
        {labels.note ? <span className="basis-full text-pretty lg:ml-auto lg:basis-auto">{labels.note}</span> : null}
      </div>
      <ul className="flex flex-col">
        {rows.map((row) => {
          const length = Math.max(24, (barMax * row.points) / most);
          const doneWidth = row.total > 0 ? (length * row.done) / row.total : 0;
          const plannedWidth = row.total > 0 ? (length * row.planned) / row.total : 0;
          const parts = [
            { key: "done", width: doneWidth, fill: "var(--brand)" },
            { key: "planned", width: plannedWidth, fill: PLANNED_FILL },
            { key: "track", width: length - doneWidth - plannedWidth, fill: TRACK },
          ].filter((entry) => entry.width > 0.5);
          let x = 0;
          const active = selected === row.key;
          const content = (
            <>
              <span className="flex min-w-0 flex-col">
                <span className="row-title truncate">{row.label}</span>
                <span className="row-meta truncate">{labels.steps(row)}</span>
              </span>
              <svg width={length + endLabel} height={BAR} className="block overflow-visible" aria-hidden="true">
                {parts.map((entry, index) => {
                  const last = index === parts.length - 1;
                  const d = part(x, Math.max(1, entry.width - (last ? 0 : GAP)), last);
                  x += entry.width;
                  return <path key={entry.key} d={d} style={{ fill: entry.fill }} />;
                })}
                <text x={length + 8} y={BAR / 2} dy="0.35em" className="fill-foreground font-mono text-[0.6875rem] font-medium">
                  {labels.points(row.points)}
                </text>
              </svg>
            </>
          );
          const classes = cn("grid w-full items-center gap-x-3 gap-y-1.5 rounded-lg px-2 py-2 text-left transition-colors duration-150", wide ? "grid-cols-[var(--label)_1fr]" : "grid-cols-1", onSelect && "hover:bg-accent/60 focus-visible:ring-ring/50 cursor-pointer outline-none focus-visible:ring-2", active && "bg-accent/70");
          return (
            <li key={row.key} className="relative" onPointerEnter={() => setHover(row.key)} onPointerLeave={() => setHover(null)}>
              {onSelect ? (
                <button type="button" onClick={() => onSelect(row.key)} aria-pressed={active} onFocus={() => setHover(row.key)} onBlur={() => setHover(null)} className={classes} style={{ ["--label" as string]: `${labelWidth}px` }}>
                  {content}
                </button>
              ) : (
                <div className={classes} style={{ ["--label" as string]: `${labelWidth}px` }}>
                  {content}
                </div>
              )}
              {hover === row.key ? (
                <ChartTip
                  x={Math.min(width - 24, labelWidth + 20 + length)}
                  y={wide ? 4 : 30}
                  width={width}
                  title={row.label}
                  rows={[
                    { color: "var(--brand)", label: labels.done, value: row.done },
                    { color: PLANNED_FILL, label: labels.planned, value: row.planned },
                    { color: TRACK, label: labels.missing, value: Math.max(0, row.total - row.done - row.planned) },
                  ]}
                />
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
