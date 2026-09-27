"use client";

import { useState } from "react";
import { ChartTip } from "@/components/charts/tip";
import { linear, niceTicks } from "@/components/charts/scale";
import { useRootScale } from "@/components/charts/use-root-scale";
import { useWidth } from "@/components/charts/use-width";
import { cn } from "@/lib/utils";

export interface FitColumn {
  week: number;
  /** All open work that week. */
  hours: number;
  /** The part the new steps add. */
  added: number;
  capacity: number;
}

/** The lighter step of the team's accent, validated as an ordinal pair with the accent itself. */
export const PLANNED_FILL = "color-mix(in oklab, var(--brand) 55%, var(--panel))";

/** A column with square feet and a 4px rounded top. */
function column(x: number, top: number, bottom: number, width: number, round: boolean): string {
  const r = round ? Math.min(4, bottom - top, width / 2) : 0;
  return `M${x} ${bottom} V${top + r} Q${x} ${top} ${x + r} ${top} H${x + width - r} Q${x + width} ${top} ${x + width} ${top + r} V${bottom} Z`;
}

/**
 * Open hours per week, stacked: what was already planned underneath and what the new steps add
 * on top, with one line for the hours the team has. Columns are at most 24px wide, 2px apart
 * where the two parts meet, and the top part carries the rounded end.
 */
export function FitColumns({ weeks, labels, height: base = 128, className }: { weeks: FitColumn[]; labels: { title: string; existing: string; added: string; capacity: string; week: (week: number) => string; weekLong: (week: number) => string; hours: (hours: number) => string }; height?: number; className?: string }) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const scale = useRootScale();
  const height = base * scale;
  const pad = { top: 16 * scale, right: 6 * scale, bottom: 22 * scale, left: 28 * scale };
  const capacity = weeks[0]?.capacity ?? 0;
  const max = Math.max(capacity, ...weeks.map((week) => week.hours), 1);
  const plot = Math.max(1, height - pad.top - pad.bottom);
  const ticks = niceTicks(0, max, Math.max(2, Math.round(plot / (34 * scale))));
  const top = ticks[ticks.length - 1] ?? max;
  const y = linear([0, top], [height - pad.bottom, pad.top]);
  const base0 = height - pad.bottom;
  const slot = (width - pad.left - pad.right) / Math.max(1, weeks.length);
  const thick = Math.min(24 * scale, Math.max(5, slot * 0.62));
  const every = slot < 24 * scale ? 2 : 1;
  const current = hover === null ? null : weeks[hover];

  return (
    <div ref={ref} className={cn("relative w-full min-w-0 select-none", className)} onPointerLeave={() => setHover(null)}>
      <svg width={width} height={height} role="img" aria-label={labels.title} className="block overflow-visible">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} className="stroke-hairline" />
            <text x={pad.left - 6 * scale} y={y(tick)} dy="0.35em" textAnchor="end" className="fill-muted-foreground font-mono text-[0.6875rem]">
              {tick}
            </text>
          </g>
        ))}
        {weeks.map((week, i) => {
          const x = pad.left + slot * i + (slot - thick) / 2;
          const existing = Math.max(0, week.hours - week.added);
          const yExisting = y(existing);
          const yAll = y(week.hours);
          const addedTall = week.added > 0 && yExisting - yAll > 2.5;
          return (
            <g key={week.week} onPointerEnter={() => setHover(i)} className={cn("transition-opacity duration-150", hover !== null && hover !== i && "opacity-45")}>
              <rect x={pad.left + slot * i} y={pad.top} width={slot} height={plot} fill="transparent" />
              {existing > 0 ? <path d={column(x, yExisting, base0, thick, !addedTall)} style={{ fill: PLANNED_FILL }} /> : null}
              {addedTall ? <path d={column(x, yAll, existing > 0 ? yExisting - 2 : base0, thick, true)} className="fill-brand" /> : null}
              {i % every === 0 ? (
                <text x={x + thick / 2} y={height - 6 * scale} textAnchor="middle" className="fill-muted-foreground font-mono text-[0.6875rem]">
                  {labels.week(week.week)}
                </text>
              ) : null}
            </g>
          );
        })}
        {capacity > 0 ? (
          <g className="pointer-events-none">
            <line x1={pad.left} x2={width - pad.right} y1={y(capacity)} y2={y(capacity)} className="stroke-foreground" strokeWidth={1} />
            <text x={pad.left + 4 * scale} y={y(capacity) - 5 * scale} className="fill-foreground font-mono text-[0.6875rem]">
              {`${labels.capacity} ${labels.hours(capacity)}`}
            </text>
          </g>
        ) : null}
      </svg>
      {current && hover !== null ? (
        <ChartTip
          x={pad.left + slot * hover + slot / 2}
          y={y(current.hours)}
          width={width}
          title={labels.weekLong(current.week)}
          rows={[
            { color: PLANNED_FILL, label: labels.existing, value: labels.hours(Math.round((current.hours - current.added) * 10) / 10) },
            { color: "var(--brand)", label: labels.added, value: labels.hours(current.added) },
            { color: "var(--foreground)", label: labels.capacity, value: labels.hours(current.capacity) },
          ]}
        />
      ) : null}
      <table className="sr-only">
        <caption>{labels.title}</caption>
        <thead>
          <tr>
            <th scope="col">{labels.weekLong(0).replace(/\s*0$/, "")}</th>
            <th scope="col">{labels.existing}</th>
            <th scope="col">{labels.added}</th>
            <th scope="col">{labels.capacity}</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.week}>
              <th scope="row">{labels.weekLong(week.week)}</th>
              <td>{labels.hours(Math.round((week.hours - week.added) * 10) / 10)}</td>
              <td>{labels.hours(week.added)}</td>
              <td>{labels.hours(week.capacity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
