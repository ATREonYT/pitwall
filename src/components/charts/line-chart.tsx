"use client";

import { useState } from "react";
import { ChartTip } from "@/components/charts/tip";
import { linear, nearestIndex, niceTicks } from "@/components/charts/scale";
import { useRootScale } from "@/components/charts/use-root-scale";
import { useWidth } from "@/components/charts/use-width";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const c = messages.charts;

export interface LinePoint {
  label: string;
  value: number;
  /** Extra line in the tooltip, like the version name. */
  note?: string;
}

/**
 * One series over an ordered axis, read the way an instrument is read: the current number first,
 * then the move that got there, then the line. A 2px stroke with a 10 % wash, a hairline grid on
 * clean ticks, a dashed target where there is one, the extreme called out, a crosshair that snaps
 * to the nearest point and gives the step change, and a footer with the range it moved through.
 */
export function LineChart({
  points,
  unit = "",
  format = (v: number) => String(v),
  height: baseHeight = 168,
  color = "var(--brand)",
  best = "min",
  betterWhen,
  target,
  title,
  summary = true,
  footer = true,
  className,
}: {
  points: LinePoint[];
  unit?: string;
  format?: (v: number) => string;
  height?: number;
  color?: string;
  /** Which extreme to label as the best value. */
  best?: "min" | "max" | "none";
  /** Which direction counts as an improvement when the delta is coloured. Defaults to `best`. */
  betterWhen?: "lower" | "higher";
  /** A dashed reference line, like the limit a rule sets. */
  target?: { value: number; label: string };
  title?: string;
  summary?: boolean;
  footer?: boolean;
  className?: string;
}) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const scale = useRootScale();
  const height = baseHeight * scale;
  // The same top margin with or without a target line, so charts set side by side share their grid.
  const pad = { top: 20 * scale, right: 24 * scale, bottom: 26 * scale, left: 52 * scale };
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const mean = values.reduce((total, v) => total + v, 0) / (values.length || 1);
  const plot = Math.max(1, height - pad.top - pad.bottom);
  const ticks = niceTicks(target ? Math.min(min, target.value) : min, target ? Math.max(max, target.value) : max, Math.max(2, Math.round(plot / (44 * scale))));
  const y = linear([ticks[0] ?? 0, ticks[ticks.length - 1] ?? 1], [height - pad.bottom, pad.top]);
  const innerWidth = Math.max(1, width - pad.left - pad.right);
  const step = points.length > 1 ? innerWidth / (points.length - 1) : 0;
  const xs = points.map((_, i) => pad.left + (points.length > 1 ? i * step : innerWidth / 2));
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${xs[i]!.toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const area = `${path} L${xs[xs.length - 1]?.toFixed(1)} ${height - pad.bottom} L${xs[0]?.toFixed(1)} ${height - pad.bottom} Z`;
  const bestIndex = best === "none" ? -1 : values.indexOf(best === "min" ? min : max);

  const last = values[values.length - 1] ?? 0;
  const previous = values[values.length - 2];
  const delta = previous === undefined ? null : last - previous;
  const lower = (betterWhen ?? (best === "max" ? "higher" : "lower")) === "lower";
  const good = delta === null || delta === 0 ? null : lower ? delta < 0 : delta > 0;
  const percent = previous ? (delta! / Math.abs(previous)) * 100 : null;

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-2", className)}>
      {summary ? (
        // Always two lines, the name and then the reading, neither of them wrapping: charts set side
        // by side then start their plots at the same height whatever their names and numbers are.
        <div className="flex flex-col gap-1.5 px-0.5">
          {title ? <span className="col-head truncate">{title}</span> : null}
          <div className="flex items-baseline gap-2.5 whitespace-nowrap">
            <span className="metric-sm">
              {format(last)}
              {unit ? <span className="text-muted-foreground font-normal"> {unit.trim()}</span> : null}
            </span>
            {delta !== null && delta !== 0 ? (
              <span className={cn("num min-w-0 truncate text-[0.6875rem] font-medium", good === null ? "text-muted-foreground" : good ? "text-ok" : "text-danger")}>
                {delta > 0 ? "+" : "−"}
                {format(Math.abs(delta))}
                {percent === null ? null : ` (${Math.abs(percent).toFixed(1)} %)`}
              </span>
            ) : (
              <span className="num text-muted-foreground text-[0.6875rem]">{c.flat}</span>
            )}
          </div>
        </div>
      ) : null}

      <div ref={ref} className="relative w-full min-w-0 select-none" onPointerLeave={() => setHover(null)}>
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={title}
          className="block overflow-visible"
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            setHover(nearestIndex(xs, event.clientX - rect.left));
          }}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} className="stroke-hairline" />
              <text x={pad.left - 8 * scale} y={y(tick)} dy="0.35em" textAnchor="end" className="fill-muted-foreground font-mono text-[0.625rem]">
                {format(tick)}
              </text>
            </g>
          ))}

          {/* The axis the numbers sit against, drawn a shade stronger than the grid. */}
          <line x1={pad.left} x2={width - pad.right} y1={height - pad.bottom} y2={height - pad.bottom} className="stroke-border" />

          {target ? (
            <g>
              <rect x={pad.left} y={y(target.value)} width={Math.max(0, width - pad.left - pad.right)} height={Math.max(0, height - pad.bottom - y(target.value))} className="fill-warn opacity-[0.07]" />
              <line x1={pad.left} x2={width - pad.right} y1={y(target.value)} y2={y(target.value)} className="stroke-warn/70" strokeWidth={1} strokeDasharray="4 3" />
              <text x={pad.left + 4 * scale} y={y(target.value) - 4 * scale} className="fill-warn font-mono text-[0.625rem] font-medium">
                {target.label}
              </text>
            </g>
          ) : null}

          <path d={area} style={{ fill: color }} className="opacity-10" />
          <path d={path} fill="none" style={{ stroke: color }} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {hover !== null ? <line x1={xs[hover]} x2={xs[hover]} y1={pad.top - 6 * scale} y2={height - pad.bottom} className="stroke-muted-foreground/60" /> : null}
          {points.map((p, i) => {
            const isLast = i === points.length - 1;
            return (
              <g key={p.label}>
                {isLast ? <circle cx={xs[i]} cy={y(p.value)} r={9 * scale} style={{ fill: color }} className="opacity-15" /> : null}
                <circle cx={xs[i]} cy={y(p.value)} r={(hover === i ? 5.5 : isLast ? 4.5 : 3.5) * scale} style={{ fill: color }} className="stroke-background" strokeWidth={2} />
                <text x={xs[i]} y={height - 8 * scale} textAnchor="middle" className={cn("font-mono text-[0.625rem]", hover === i || isLast ? "fill-foreground" : "fill-muted-foreground")}>
                  {p.label}
                </text>
                {i === bestIndex && !isLast ? (
                  <text x={xs[i]} y={y(p.value) - 11 * scale} textAnchor="middle" className="fill-foreground font-mono text-[0.625rem] font-medium">
                    {format(p.value)}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
        {hover !== null && points[hover] ? (
          <ChartTip
            x={xs[hover]!}
            y={y(points[hover]!.value)}
            width={width}
            title={points[hover]!.note ?? points[hover]!.label}
            rows={[
              { color, label: title ?? points[hover]!.label, value: `${format(points[hover]!.value)}${unit}` },
              ...(hover > 0 ? [{ label: c.change, value: stepLabel(values[hover]! - values[hover - 1]!, format) }] : []),
            ]}
          />
        ) : null}
      </div>

      {footer ? (
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-0.5 px-0.5 text-[0.6875rem]">
          <Stat label={c.low} value={`${format(min)}${unit}`} />
          <Stat label={c.high} value={`${format(max)}${unit}`} />
          <Stat label={c.mean} value={`${format(mean)}${unit}`} />
          <span className="num ml-auto whitespace-nowrap">{fillCount(points.length)}</span>
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex items-baseline gap-1 whitespace-nowrap">
      <span className="uppercase tracking-[0.06em]">{label}</span>
      <span className="num text-foreground/80 font-medium">{value}</span>
    </span>
  );
}

function stepLabel(step: number, format: (v: number) => string) {
  if (step === 0) return c.flat;
  return `${step > 0 ? "+" : "−"}${format(Math.abs(step))}`;
}

function fillCount(count: number) {
  return c.points.replace("{count}", String(count));
}
