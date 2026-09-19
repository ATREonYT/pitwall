import type { ReactNode } from "react";
import { Grow } from "@/components/motion/grow";
import { cn } from "@/lib/utils";

export interface HBarSeries {
  name: string;
  color: string;
}

export interface HBarRow {
  label: ReactNode;
  values: number[];
  /** Optional per-row note under the label. */
  note?: ReactNode;
}

/**
 * Horizontal bars for a few series per row (planned vs actual): thin bars with a 4px data end,
 * value at the tip, a legend on top, the track in a lighter step of the surface.
 */
export function HBars({ rows, series, max, format = (v: number) => String(v), className }: { rows: HBarRow[]; series: HBarSeries[]; max?: number; format?: (v: number) => string; className?: string }) {
  const top = max ?? Math.max(1, ...rows.flatMap((row) => row.values));
  return (
    <div className={cn("flex flex-col", className)}>
      {series.length > 1 ? (
        <div className="text-muted-foreground flex items-center gap-4 px-3 py-2 text-xs">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-3 rounded-[2px]" style={{ background: s.color }} aria-hidden="true" />
              {s.name}
            </span>
          ))}
        </div>
      ) : null}
      {rows.map((row, index) => (
        <div key={index} className="row-item hover:bg-accent/40 grid grid-cols-[8rem_1fr] items-center gap-3 px-3 py-2.5 md:grid-cols-[11rem_1fr]">
          <div className="min-w-0">
            <div className="truncate text-[0.8125rem] font-medium">{row.label}</div>
            {row.note ? <div className="text-muted-foreground truncate text-xs">{row.note}</div> : null}
          </div>
          <div className="flex flex-col gap-1">
            {row.values.map((value, i) => {
              const pct = Math.max(0, Math.min(100, (value / top) * 100));
              return (
                <div key={i} className="flex items-center gap-2">
                  <div className="bg-accent/50 h-2 flex-1 rounded-full">
                    <Grow className="h-2 rounded-full" delay={0.06 * index + 0.05 * i} style={{ width: `${pct}%`, background: series[i]?.color, minWidth: value > 0 ? 2 : 0 }} />
                  </div>
                  <span className="num text-muted-foreground w-16 text-right text-xs">{format(value)}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
