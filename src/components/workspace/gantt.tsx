"use client";

import { useState } from "react";
import { ChartTip, type TipRow } from "@/components/charts/tip";
import { useRootScale } from "@/components/charts/use-root-scale";
import { useWidth } from "@/components/charts/use-width";
import { cn } from "@/lib/utils";

export interface GanttItem {
  id: string;
  title: string;
  owner: string;
  /** Week numbers, 1-based, inclusive. */
  start: number;
  end: number;
  buffer: number;
  critical?: boolean;
  progress: number;
  tasksDone?: number;
  tasksTotal?: number;
  milestone?: boolean;
  risk?: boolean;
  dependsOn?: string[];
}

export interface GanttLabels {
  week: string;
  today: string;
  buffer: string;
  capacity: string;
  load: string;
  hours: string;
  owner: string;
  progress: (done: number, total: number) => string;
  bufferWeeks: (weeks: number) => string;
  range: (start: number, end: number, from: string, to: string) => string;
  todayAt: (date: string) => string;
}

const BASE_COL = 58;
const BASE_ROW = 36;
const BASE_HEAD = 50;
const BASE_LOAD = 84;

/**
 * The season as an engineering timeline: month and week bands with dates, a solid today line,
 * bars with their progress fill and hatched buffer, the critical path outlined, dependency
 * connectors, point milestones as diamonds, and open hours per week under it. Hover for the
 * numbers; click a row for the milestone.
 */
export function Gantt({ items, weeks, todayAt, weekDate, shortDate, labels, onSelect, load, capacity }: { items: GanttItem[]; weeks: number; todayAt: number; weekDate: (week: number) => Date; shortDate: (date: Date) => string; labels: GanttLabels; onSelect?: (id: string) => void; load?: number[]; capacity?: number }) {
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const scale = useRootScale();
  const { ref: plotRef, width: plotWidth } = useWidth<HTMLDivElement>(weeks * BASE_COL);
  // Weeks widen to fill a large monitor rather than leaving the panel half empty.
  const COL = Math.max(BASE_COL * scale, (plotWidth - 24 * scale) / weeks);
  const ROW = BASE_ROW * scale;
  const HEAD = BASE_HEAD * scale;
  const LOAD = BASE_LOAD * scale;
  const width = weeks * COL + 24 * scale;
  const rowsHeight = items.length * ROW;
  const height = HEAD + rowsHeight + (load ? LOAD : 0);
  const x = (week: number) => (week - 1) * COL;
  const todayX = x(todayAt);
  const byId = new Map(items.map((item) => [item.id, item]));
  const bar = (item: GanttItem) => ({ x0: x(item.start) + 3, x1: x(item.end + 1) - 3 });
  const months: { x: number; label: string }[] = [];
  for (let week = 1; week <= weeks; week++) {
    const date = weekDate(week);
    const label = date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
    if (months.length === 0 || months[months.length - 1]!.label !== label) months.push({ x: x(week), label });
  }
  const loadMax = load ? Math.max(capacity ?? 0, ...load, 1) : 1;
  const hovered = hover ? byId.get(hover.id) : undefined;

  function tipRows(item: GanttItem): TipRow[] {
    const rows: TipRow[] = [{ label: labels.owner, value: item.owner }];
    if (!item.milestone) rows.push({ label: labels.range(item.start, item.end, shortDate(weekDate(item.start)), shortDate(new Date(weekDate(item.end + 1).getTime() - 86_400_000))), value: `W${item.start}–${item.end}` });
    else rows.push({ label: shortDate(weekDate(item.start)), value: `W${item.start}` });
    if (typeof item.tasksTotal === "number" && item.tasksTotal > 0) rows.push({ label: labels.progress(item.tasksDone ?? 0, item.tasksTotal), value: `${Math.round(item.progress * 100)}%`, color: "var(--brand)" });
    if (item.buffer > 0) rows.push({ label: labels.buffer, value: labels.bufferWeeks(item.buffer) });
    return rows;
  }

  return (
    <div className="grid grid-cols-[9rem_1fr] md:grid-cols-[11rem_1fr]">
      <div className="bg-panel relative z-10">
        <div style={{ height: HEAD }} />
        {items.map((item) => (
          <button key={item.id} type="button" onClick={() => onSelect?.(item.id)} onPointerEnter={() => setHover({ id: item.id, x: bar(item).x1, y: HEAD + items.indexOf(item) * ROW })} className={cn("row-item hover:bg-accent/50 flex w-full flex-col justify-center px-3 text-left md:px-4", hover?.id === item.id && "bg-accent/50")} style={{ height: ROW }}>
            <span className="truncate text-[0.8125rem] font-medium">{item.title}</span>
            <span className="text-muted-foreground truncate text-[0.6875rem]">{item.owner}</span>
          </button>
        ))}
        {load ? (
          <div className="flex flex-col justify-center px-3 md:px-4" style={{ height: LOAD }}>
            <span className="label-mono text-muted-foreground">{labels.load}</span>
          </div>
        ) : null}
      </div>
      <div ref={plotRef} className="relative overflow-x-auto" onPointerLeave={() => setHover(null)}>
        <svg width={width} height={height} className="block" role="img">
          <defs>
            <pattern id="gantt-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" className="stroke-muted-foreground/45" strokeWidth="1.5" />
            </pattern>
          </defs>
          {/* week grid */}
          {Array.from({ length: weeks }, (_, i) => i + 1).map((week) => (
            <g key={week}>
              <line x1={x(week)} x2={x(week)} y1={HEAD - 32} y2={height} className={cn("stroke-hairline/70", months.some((m) => m.x === x(week) && week > 1) && "stroke-hairline")} />
              <text x={x(week) + 6} y={HEAD - 20} className={cn("font-mono text-[0.625rem]", Math.floor(todayAt) === week ? "fill-foreground" : "fill-muted-foreground")}>
                {labels.week}
                {week}
              </text>
              <text x={x(week) + 6} y={HEAD - 7} className="fill-muted-foreground/70 font-mono text-[0.5625rem]">
                {shortDate(weekDate(week))}
              </text>
            </g>
          ))}
          {months.map((month) => (
            <text key={month.label + month.x} x={month.x + 6} y={11} className="fill-muted-foreground font-mono text-[0.625rem] uppercase tracking-wider">
              {month.label}
            </text>
          ))}
          <line x1={0} x2={width} y1={HEAD} y2={HEAD} className="stroke-hairline" />
          {items.map((_, index) => (
            <line key={index} x1={0} x2={width} y1={HEAD + (index + 1) * ROW} y2={HEAD + (index + 1) * ROW} className="stroke-hairline/60" />
          ))}
          {/* dependency connectors */}
          {items.map((item, index) =>
            (item.dependsOn ?? []).map((depId) => {
              const dep = byId.get(depId);
              if (!dep) return null;
              const from = dep.milestone ? x(dep.start) + COL / 2 + 6 : bar(dep).x1;
              const fromY = HEAD + items.indexOf(dep) * ROW + ROW / 2;
              const to = item.milestone ? x(item.start) + COL / 2 - 7 : bar(item).x0;
              const toY = HEAD + index * ROW + ROW / 2;
              const mid = Math.max(from + 6, to - 8);
              return <path key={`${item.id}-${depId}`} d={`M${from} ${fromY} H${mid} V${toY} H${to - 1}`} fill="none" className="stroke-muted-foreground/40" strokeWidth={1} />;
            }),
          )}
          {/* bars */}
          {items.map((item, index) => {
            const top = HEAD + index * ROW;
            const yc = top + ROW / 2;
            const { x0, x1 } = bar(item);
            const w = Math.max(6, x1 - x0);
            return (
              <g key={item.id} role="button" tabIndex={0} aria-label={item.title} onClick={() => onSelect?.(item.id)} onKeyDown={(event) => (event.key === "Enter" || event.key === " " ? (event.preventDefault(), onSelect?.(item.id)) : undefined)} onPointerEnter={() => setHover({ id: item.id, x: item.milestone ? x(item.start) + COL / 2 : x1, y: top })} className="cursor-pointer outline-none">
                <rect x={0} y={top} width={width} height={ROW} className={cn("fill-transparent", hover?.id === item.id && "fill-accent/40")} />
                {item.milestone ? (
                  <rect x={x(item.start) + COL / 2 - 6} y={yc - 6} width={12} height={12} transform={`rotate(45 ${x(item.start) + COL / 2} ${yc})`} className={cn(item.critical ? "fill-brand" : "fill-muted-foreground")} />
                ) : (
                  <>
                    {item.buffer > 0 ? <rect x={x1} y={yc - 6} width={item.buffer * COL - 3} height={12} fill="url(#gantt-hatch)" rx={1} /> : null}
                    <rect x={x0} y={yc - 8} width={w} height={16} rx={2} className={item.risk ? "fill-danger/25" : "fill-accent"} />
                    <rect x={x0} y={yc - 8} width={Math.max(0, w * Math.min(1, item.progress))} height={16} rx={2} className={item.risk ? "fill-danger/80" : "fill-brand/85"} />
                    {item.critical ? <rect x={x0 + 0.75} y={yc - 7.25} width={w - 1.5} height={14.5} rx={2} fill="none" className="stroke-brand-foreground" strokeWidth={1.5} /> : null}
                    {typeof item.tasksTotal === "number" && item.tasksTotal > 0 && w > 54 ? (
                      <text x={x1 - 6} y={yc} dy="0.35em" textAnchor="end" className="fill-foreground font-mono text-[0.625rem]">
                        {item.tasksDone}/{item.tasksTotal}
                      </text>
                    ) : null}
                  </>
                )}
              </g>
            );
          })}
          {/* load */}
          {load ? (
            <g>
              <line x1={0} x2={width} y1={HEAD + rowsHeight} y2={HEAD + rowsHeight} className="stroke-hairline" />
              {load.map((hours, i) => {
                const h = (hours / loadMax) * (LOAD - 22);
                const cx = x(i + 1) + COL / 2;
                const top = HEAD + rowsHeight + LOAD - 8 - h;
                return (
                  <g key={i}>
                    <rect x={cx - 9} y={top} width={18} height={h} rx={h > 4 ? 3 : 0} className={cn(i + 1 === Math.floor(todayAt) ? "fill-brand" : "fill-brand/55")} />
                    {hours > 0 && hours === Math.max(...load) && load.indexOf(hours) === i ? (
                      <text x={cx} y={top - 4} textAnchor="middle" className="fill-foreground font-mono text-[0.625rem]">
                        {Math.round(hours * 10) / 10}
                      </text>
                    ) : null}
                  </g>
                );
              })}
              {typeof capacity === "number" ? (
                <g>
                  <line x1={0} x2={width} y1={HEAD + rowsHeight + LOAD - 8 - (capacity / loadMax) * (LOAD - 22)} y2={HEAD + rowsHeight + LOAD - 8 - (capacity / loadMax) * (LOAD - 22)} className="stroke-warn" />
                  <text x={6} y={HEAD + rowsHeight + LOAD - 12 - (capacity / loadMax) * (LOAD - 22)} className="fill-muted-foreground font-mono text-[0.5625rem]">
                    {labels.capacity} {capacity} {labels.hours}
                  </text>
                </g>
              ) : null}
            </g>
          ) : null}
          {/* today */}
          <line x1={todayX} x2={todayX} y1={HEAD - 32} y2={height} className="stroke-danger" strokeWidth={1} />
          <rect x={todayX - 1} y={HEAD - 32} width={2} height={4} className="fill-danger" />
        </svg>
        <div className="bg-background/90 pointer-events-none absolute bottom-1 label-mono text-danger rounded-[2px] px-1 py-0.5" style={{ left: Math.min(width - 120, todayX + 4) }}>
          {labels.todayAt(shortDate(weekDate(todayAt)))}
        </div>
        {hovered && hover ? <ChartTip x={Math.min(hover.x, width - 40)} y={hover.y + 4} width={width} title={hovered.title} rows={tipRows(hovered)} /> : null}
      </div>
    </div>
  );
}
