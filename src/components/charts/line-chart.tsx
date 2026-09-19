"use client";

import { useState } from "react";
import { ChartTip } from "@/components/charts/tip";
import { linear, nearestIndex, niceTicks } from "@/components/charts/scale";
import { useRootScale } from "@/components/charts/use-root-scale";
import { useWidth } from "@/components/charts/use-width";
import { cn } from "@/lib/utils";

export interface LinePoint {
  label: string;
  value: number;
  /** Extra line in the tooltip, like the version name. */
  note?: string;
}

/**
 * One series over an ordered axis: a 2px line, ring-marked points, hairline grid with clean ticks,
 * the extreme labelled, and a crosshair tooltip that snaps to the nearest point. One axis only.
 */
export function LineChart({
  points,
  unit = "",
  format = (v: number) => String(v),
  height: baseHeight = 168,
  color = "var(--brand)",
  best = "min",
  title,
  className,
}: {
  points: LinePoint[];
  unit?: string;
  format?: (v: number) => string;
  height?: number;
  color?: string;
  /** Which extreme to label as the best value. */
  best?: "min" | "max" | "none";
  title?: string;
  className?: string;
}) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const scale = useRootScale();
  const height = baseHeight * scale;
  const pad = { top: 30 * scale, right: 24 * scale, bottom: 26 * scale, left: 52 * scale };
  const values = points.map((p) => p.value);
  const ticks = niceTicks(Math.min(...values), Math.max(...values), 3);
  const y = linear([ticks[0] ?? 0, ticks[ticks.length - 1] ?? 1], [height - pad.bottom, pad.top]);
  const innerWidth = Math.max(1, width - pad.left - pad.right);
  const step = points.length > 1 ? innerWidth / (points.length - 1) : 0;
  const xs = points.map((_, i) => pad.left + (points.length > 1 ? i * step : innerWidth / 2));
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${xs[i]!.toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const area = `${path} L${xs[xs.length - 1]?.toFixed(1)} ${height - pad.bottom} L${xs[0]?.toFixed(1)} ${height - pad.bottom} Z`;
  const bestIndex = best === "none" ? -1 : values.indexOf(best === "min" ? Math.min(...values) : Math.max(...values));

  return (
    <div ref={ref} className={cn("relative w-full min-w-0 select-none", className)} onPointerLeave={() => setHover(null)}>
      {title ? <div className="label-mono text-muted-foreground absolute top-0 left-0">{title}</div> : null}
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
        <path d={area} style={{ fill: color }} className="opacity-10" />
        <path d={path} fill="none" style={{ stroke: color }} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null ? <line x1={xs[hover]} x2={xs[hover]} y1={pad.top - 6 * scale} y2={height - pad.bottom} className="stroke-muted-foreground/60" /> : null}
        {points.map((p, i) => (
          <g key={p.label}>
            <circle cx={xs[i]} cy={y(p.value)} r={(hover === i ? 5.5 : 4) * scale} style={{ fill: color }} className="stroke-background" strokeWidth={2} />
            <text x={xs[i]} y={height - 8 * scale} textAnchor="middle" className={cn("font-mono text-[0.625rem]", hover === i ? "fill-foreground" : "fill-muted-foreground")}>
              {p.label}
            </text>
            {i === bestIndex ? (
              <text x={xs[i]} y={y(p.value) - 11 * scale} textAnchor="middle" className="fill-foreground font-mono text-[0.625rem] font-medium">
                {format(p.value)}
                {unit}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
      {hover !== null && points[hover] ? <ChartTip x={xs[hover]!} y={y(points[hover]!.value)} width={width} title={points[hover]!.note ?? points[hover]!.label} rows={[{ color, label: title ?? points[hover]!.label, value: `${format(points[hover]!.value)}${unit}` }]} /> : null}
    </div>
  );
}
