import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface TipRow {
  /** Series colour for the short line key. */
  color?: string;
  label: string;
  value: ReactNode;
}

/**
 * One tooltip for every chart: the value leads, the label follows, a short stroke keys the series.
 * Positioned inside a `relative` chart wrapper; flips left near the right edge.
 */
export function ChartTip({ x, y, width, title, rows, footer, className }: { x: number; y: number; width: number; title?: ReactNode; rows: TipRow[]; /** A line of prose under the figures, like a note someone left. */ footer?: ReactNode; className?: string }) {
  const flip = x > width * 0.62;
  return (
    <div
      role="status"
      className={cn("bg-popover border-border/60 pointer-events-none absolute z-20 min-w-32 rounded-lg border px-2.5 py-2 text-xs", className)}
      style={{ left: flip ? undefined : x + 12, right: flip ? width - x + 12 : undefined, top: Math.max(0, y - 8) }}
    >
      {title ? <div className="label-quiet text-muted-foreground mb-1">{title}</div> : null}
      {rows.map((row) => (
        <div key={row.label} className="flex items-center gap-2 py-0.5">
          {row.color ? <span className="inline-block h-0.5 w-3 shrink-0 rounded-full" style={{ background: row.color }} aria-hidden="true" /> : null}
          <span className="num text-foreground font-medium">{row.value}</span>
          <span className="text-muted-foreground ml-auto pl-3">{row.label}</span>
        </div>
      ))}
      {footer ? <p className="text-muted-foreground mt-1 max-w-56 text-pretty">{footer}</p> : null}
    </div>
  );
}
