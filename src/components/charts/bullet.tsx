import type { ReactNode } from "react";
import { Grow } from "@/components/motion/grow";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const c = messages.charts;

export interface BulletRow {
  label: ReactNode;
  note?: ReactNode;
  /** What was committed to. Drawn as a tick on the track. */
  plan: number;
  /** What actually happened. Drawn as the bar. */
  actual: number;
}

/**
 * A bullet row per category: one track, the actual as the bar, the plan as a tick on it, and the
 * three numbers lined up in tabular columns on the right so a column can be read down. The bar
 * turns red past its own plan, so an overrun is visible before the numbers are read.
 */
export function Bullet({
  rows,
  max,
  format = (v: number) => String(v),
  planLabel = c.planned,
  actualLabel = c.actual,
  totalLabel = c.total,
  color = "var(--cat-1)",
  className,
}: {
  rows: BulletRow[];
  max?: number;
  format?: (v: number) => string;
  planLabel?: string;
  actualLabel?: string;
  totalLabel?: string;
  color?: string;
  className?: string;
}) {
  const top = max ?? Math.max(1, ...rows.flatMap((row) => [row.plan, row.actual]));
  const plan = rows.reduce((total, row) => total + row.plan, 0);
  const actual = rows.reduce((total, row) => total + row.actual, 0);
  const cols = "grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-3 md:grid-cols-[minmax(7rem,1.1fr)_minmax(0,2fr)_5rem_5rem_5rem]";

  return (
    <div className={cn("flex flex-col", className)}>
      <div className={cn(cols, "text-muted-foreground px-3 pt-2 pb-1.5")}>
        <span className="col-head">{c.category}</span>
        <span className="col-head hidden md:block">
          <span className="text-foreground/70">▮</span> {actualLabel} <span className="text-muted-foreground/60">· ▏{planLabel}</span>
        </span>
        <span className="col-head text-right">{actualLabel}</span>
        <span className="col-head hidden text-right md:block">{planLabel}</span>
        <span className="col-head hidden text-right md:block">{c.left}</span>
      </div>

      {rows.map((row, index) => {
        const over = row.actual > row.plan;
        const width = Math.max(0, Math.min(100, (row.actual / top) * 100));
        const tick = Math.max(0, Math.min(100, (row.plan / top) * 100));
        return (
          <div key={index} className={cn(cols, "row-item hover:bg-accent/40 px-3 py-2.5")}>
            <div className="min-w-0">
              <div className="row-title truncate">{row.label}</div>
              {row.note ? <div className="row-meta truncate">{row.note}</div> : null}
            </div>
            <div className="col-span-2 flex items-center md:col-span-1">
              <div className="bg-accent/50 relative h-2.5 w-full rounded-full">
                <Grow className="h-2.5 rounded-full" delay={0.05 * index} style={{ width: `${width}%`, background: over ? "var(--danger)" : color, minWidth: row.actual > 0 ? 3 : 0 }} />
                <span
                  className="bg-foreground/75 absolute top-[-3px] bottom-[-3px] w-0.5 rounded-full"
                  style={{ left: `calc(${tick}% - 1px)` }}
                  aria-hidden="true"
                />
              </div>
            </div>
            <span className="num hidden text-right text-[0.8125rem] font-medium md:block">{format(row.actual)}</span>
            <span className="num text-muted-foreground hidden text-right text-[0.8125rem] md:block">{format(row.plan)}</span>
            <span className={cn("num text-right text-[0.8125rem] font-medium", over ? "text-danger" : "text-muted-foreground")}>{over ? `−${format(row.actual - row.plan)}` : format(row.plan - row.actual)}</span>
          </div>
        );
      })}

      <div className={cn(cols, "border-hairline mt-1 border-t px-3 pt-2.5 pb-2")}>
        <span className="row-title">{totalLabel}</span>
        <span className="hidden md:block" />
        <span className="num hidden text-right text-[0.8125rem] font-semibold md:block">{format(actual)}</span>
        <span className="num text-muted-foreground hidden text-right text-[0.8125rem] md:block">{format(plan)}</span>
        <span className={cn("num text-right text-[0.8125rem] font-semibold", actual > plan ? "text-danger" : "text-ok")}>{actual > plan ? `−${format(actual - plan)}` : format(plan - actual)}</span>
      </div>
    </div>
  );
}
