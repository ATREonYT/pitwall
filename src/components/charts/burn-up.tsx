"use client";

import { useState } from "react";
import { ChartTip } from "@/components/charts/tip";
import { linear, nearestIndex, niceTicks } from "@/components/charts/scale";
import { useRootScale } from "@/components/charts/use-root-scale";
import { useWidth } from "@/components/charts/use-width";
import { cn } from "@/lib/utils";

export interface BurnUpPoint {
  week: number;
  scope: number;
  done: number;
}

export interface BurnUpLabels {
  scope: string;
  done: string;
  owed: string;
  today: string;
  deadline: string;
  week: (week: number) => string;
  finished: (done: number, scope: number) => string;
}

/**
 * A burn-up: what the plan has asked for by each week as a step line, what is actually finished as
 * a solid line, and the gap between them shaded, because that gap is the thing a team has to close.
 * The step in the scope line shows the week the season front-loads, which a bar of "percent done"
 * never does.
 */
export function BurnUp({
  points,
  todayWeek,
  deadlineWeek,
  labels,
  height: baseHeight = 190,
  className,
}: {
  points: BurnUpPoint[];
  todayWeek: number;
  deadlineWeek?: number;
  labels: BurnUpLabels;
  height?: number;
  className?: string;
}) {
  const { ref, width } = useWidth<HTMLDivElement>(360);
  const [hover, setHover] = useState<number | null>(null);
  const scale = useRootScale();
  const height = baseHeight * scale;
  const pad = { top: 14 * scale, right: 14 * scale, bottom: 26 * scale, left: 34 * scale };
  const inner = Math.max(1, width - pad.left - pad.right);
  const plot = Math.max(1, height - pad.top - pad.bottom);
  const top = Math.max(1, ...points.map((p) => p.scope));
  const ticks = niceTicks(0, top, Math.max(2, Math.round(plot / (42 * scale))));
  const y = linear([0, ticks[ticks.length - 1] ?? top], [height - pad.bottom, pad.top]);
  const step = points.length > 1 ? inner / (points.length - 1) : 0;
  const xs = points.map((_, i) => pad.left + i * step);

  // The commitment moves in steps: it holds flat through a week and jumps when the next one lands.
  const scopePath = points
    .map((p, i) => (i === 0 ? `M${xs[i]!.toFixed(1)} ${y(p.scope).toFixed(1)}` : `L${xs[i]!.toFixed(1)} ${y(points[i - 1]!.scope).toFixed(1)} L${xs[i]!.toFixed(1)} ${y(p.scope).toFixed(1)}`))
    .join(" ");
  const upto = points.filter((p) => p.week <= todayWeek);
  const donePath = upto.map((p, i) => `${i === 0 ? "M" : "L"}${xs[i]!.toFixed(1)} ${y(p.done).toFixed(1)}`).join(" ");
  const gap =
    upto.length > 1
      ? `${upto.map((p, i) => `${i === 0 ? "M" : "L"}${xs[i]!.toFixed(1)} ${y(p.scope).toFixed(1)}`).join(" ")} ${[...upto]
          .reverse()
          .map((p, i) => `L${xs[upto.length - 1 - i]!.toFixed(1)} ${y(p.done).toFixed(1)}`)
          .join(" ")} Z`
      : "";
  const now = points.find((p) => p.week === todayWeek) ?? points[points.length - 1]!;
  const total = points[points.length - 1]?.scope ?? now.scope;
  const owed = now.scope - now.done;
  const todayX = pad.left + (todayWeek - 1) * step;
  const deadlineX = deadlineWeek ? pad.left + (deadlineWeek - 1) * step : null;

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-2.5", className)}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-0.5">
        <span className="metric-sm">{labels.finished(now.done, total)}</span>
        {owed > 0 ? <span className="num text-warn text-[0.75rem] font-medium">{labels.owed.replace("{count}", String(owed))}</span> : null}
        <span className="text-muted-foreground ml-auto flex items-center gap-3 text-[0.75rem]">
          <span className="flex items-center gap-1.5">
            <span className="bg-brand inline-block h-0.5 w-4 rounded-full" aria-hidden="true" />
            {labels.done}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-muted-foreground/70 inline-block h-0.5 w-4 rounded-full" aria-hidden="true" />
            {labels.scope}
          </span>
        </span>
      </div>

      <div ref={ref} className="relative w-full min-w-0 select-none" onPointerLeave={() => setHover(null)}>
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={labels.finished(now.done, total)}
          className="block overflow-visible"
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            setHover(nearestIndex(xs, event.clientX - rect.left));
          }}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} className="stroke-hairline" />
              <text x={pad.left - 7 * scale} y={y(tick)} dy="0.35em" textAnchor="end" className="fill-muted-foreground font-mono text-[0.6875rem]">
                {tick}
              </text>
            </g>
          ))}

          {gap ? <path d={gap} className="fill-warn opacity-[0.09]" /> : null}

          {deadlineX !== null ? (
            <g>
              <line x1={deadlineX} x2={deadlineX} y1={pad.top} y2={height - pad.bottom} className="stroke-warn/60" strokeDasharray="3 3" />
              <text x={deadlineX - 5 * scale} y={pad.top + 2 * scale} textAnchor="end" className="fill-warn font-mono text-[0.6875rem] font-medium">
                {labels.deadline}
              </text>
            </g>
          ) : null}

          <path d={scopePath} fill="none" className="stroke-muted-foreground/70" strokeWidth={1.5} strokeLinejoin="round" />
          <path d={donePath} fill="none" className="stroke-brand" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />

          <line x1={todayX} x2={todayX} y1={pad.top - 4 * scale} y2={height - pad.bottom} className="stroke-danger" />
          <text x={todayX + 5 * scale} y={pad.top + 2 * scale} className="fill-danger font-mono text-[0.6875rem] font-medium">
            {labels.today}
          </text>

          {upto.length > 0 ? <circle cx={xs[upto.length - 1]} cy={y(upto[upto.length - 1]!.done)} r={4 * scale} className="fill-brand stroke-background" strokeWidth={2} /> : null}
          {hover !== null ? <line x1={xs[hover]} x2={xs[hover]} y1={pad.top - 4 * scale} y2={height - pad.bottom} className="stroke-muted-foreground/50" /> : null}

          {points.map((p, i) => (
            <text key={p.week} x={xs[i]} y={height - 8 * scale} textAnchor="middle" className={cn("font-mono text-[0.6875rem]", p.week === todayWeek || hover === i ? "fill-foreground" : "fill-muted-foreground/70")}>
              {points.length > 10 && p.week % 2 === 0 && p.week !== todayWeek ? "" : p.week}
            </text>
          ))}
        </svg>
        {hover !== null && points[hover] ? (
          <ChartTip
            x={xs[hover]!}
            y={y(points[hover]!.scope)}
            width={width}
            title={labels.week(points[hover]!.week)}
            rows={[
              { color: "var(--muted-foreground)", label: labels.scope, value: points[hover]!.scope },
              ...(points[hover]!.week <= todayWeek ? [{ color: "var(--brand)", label: labels.done, value: points[hover]!.done }] : []),
            ]}
          />
        ) : null}
      </div>
    </div>
  );
}
