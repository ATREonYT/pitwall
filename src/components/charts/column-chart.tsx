"use client";

import { useState } from "react";
import { ChartTip } from "@/components/charts/tip";
import { linear, niceTicks } from "@/components/charts/scale";
import { useRootScale } from "@/components/charts/use-root-scale";
import { useWidth } from "@/components/charts/use-width";
import { cn } from "@/lib/utils";

export interface Column {
  label: string;
  value: number;
  /** Tooltip detail. */
  note?: string;
  /** Marks the current period. */
  current?: boolean;
}

/**
 * Columns from one baseline, at most 24px thick with a 4px rounded cap; a reference line for a
 * limit; the hovered column lifts and carries its own tooltip.
 */
export function ColumnChart({ columns, limit, limitLabel, unit = "", format = (v: number) => String(v), height: baseHeight = 96, color = "var(--brand)", className, title }: { columns: Column[]; limit?: number; limitLabel?: string; unit?: string; format?: (v: number) => string; height?: number; color?: string; className?: string; title?: string }) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const scale = useRootScale();
  const height = baseHeight * scale;
  const pad = { top: 10 * scale, right: 8 * scale, bottom: 20 * scale, left: 32 * scale };
  const max = Math.max(limit ?? 0, ...columns.map((c) => c.value), 1);
  const plot = Math.max(1, height - pad.top - pad.bottom);
  const ticks = niceTicks(0, max, Math.max(2, Math.round(plot / (40 * scale))));
  const top = ticks[ticks.length - 1] ?? max;
  const y = linear([0, top], [height - pad.bottom, pad.top]);
  const slot = (width - pad.left - pad.right) / Math.max(1, columns.length);
  const thickness = Math.min(24 * scale, Math.max(6, slot * 0.55));
  return (
    <div ref={ref} className={cn("relative w-full min-w-0 select-none", className)} onPointerLeave={() => setHover(null)}>
      <svg width={width} height={height} role="img" aria-label={title} className="block overflow-visible">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} className="stroke-hairline" />
            <text x={pad.left - 6 * scale} y={y(tick)} dy="0.35em" textAnchor="end" className="fill-muted-foreground font-mono text-[0.6875rem]">
              {format(tick)}
            </text>
          </g>
        ))}
        {columns.map((column, i) => {
          const x = pad.left + slot * i + (slot - thickness) / 2;
          const yTop = y(column.value);
          const h = Math.max(0, height - pad.bottom - yTop);
          const r = Math.min(4 * scale, h);
          const d = `M${x} ${height - pad.bottom} V${yTop + r} Q${x} ${yTop} ${x + r} ${yTop} H${x + thickness - r} Q${x + thickness} ${yTop} ${x + thickness} ${yTop + r} V${height - pad.bottom} Z`;
          return (
            <g key={column.label} onPointerEnter={() => setHover(i)}>
              <rect x={pad.left + slot * i} y={pad.top} width={slot} height={height - pad.top - pad.bottom} fill="transparent" />
              {h > 0 ? <path d={d} style={{ fill: color }} className={cn(hover === i ? "opacity-100" : column.current ? "opacity-90" : "opacity-60")} /> : null}
              <text x={x + thickness / 2} y={height - 6 * scale} textAnchor="middle" className={cn("font-mono text-[0.6875rem]", column.current ? "fill-foreground" : "fill-muted-foreground")}>
                {column.label}
              </text>
            </g>
          );
        })}
        {typeof limit === "number" ? (
          <g>
            <rect x={pad.left} y={pad.top} width={Math.max(0, width - pad.left - pad.right)} height={Math.max(0, y(limit) - pad.top)} className="fill-warn opacity-[0.07]" />
            <line x1={pad.left} x2={width - pad.right} y1={y(limit)} y2={y(limit)} className="stroke-warn" strokeWidth={1} strokeDasharray="4 3" />
            {limitLabel ? (
              <text x={width - pad.right} y={y(limit) - 4} textAnchor="end" className="fill-muted-foreground font-mono text-[0.6875rem]">
                {limitLabel}
              </text>
            ) : null}
          </g>
        ) : null}
      </svg>
      {hover !== null && columns[hover] ? <ChartTip x={pad.left + slot * hover + slot / 2} y={y(columns[hover]!.value)} width={width} title={columns[hover]!.note ?? columns[hover]!.label} rows={[{ color, label: title ?? columns[hover]!.label, value: `${format(columns[hover]!.value)}${unit}` }]} /> : null}
    </div>
  );
}
