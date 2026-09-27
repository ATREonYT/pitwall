"use client";

import { useState } from "react";
import { ChartTip } from "@/components/charts/tip";
import { cn } from "@/lib/utils";

export interface MatrixItem {
  id: string;
  key: string;
  title: string;
  x: number;
  y: number;
  note?: string;
}

/**
 * A 5 by 5 impact/probability grid: one hue, darker where the score is higher, items placed in
 * their cell with a key label. Hover a cell for its items.
 */
export function Matrix({ items, xLabel, yLabel, size = 5, className, onSelect }: { items: MatrixItem[]; xLabel: string; yLabel: string; size?: number; className?: string; onSelect?: (id: string) => void }) {
  const [hover, setHover] = useState<{ x: number; y: number; px: number; py: number } | null>(null);
  const cells = Array.from({ length: size }, (_, i) => i + 1);
  const at = (x: number, y: number) => items.filter((item) => item.x === x && item.y === y);
  return (
    <div className={cn("relative", className)} onPointerLeave={() => setHover(null)}>
      <div className="grid grid-cols-[1.25rem_1rem_1fr] gap-x-2 gap-y-1">
        <div className="label-quiet text-muted-foreground row-span-1 flex items-center justify-center [writing-mode:vertical-rl] rotate-180">{yLabel}</div>
        <div className="grid" style={{ gridTemplateRows: `repeat(${size}, minmax(0, 1fr))` }}>
          {[...cells].reverse().map((y) => (
            <span key={y} className="num text-muted-foreground flex items-center justify-end pr-1 text-[0.6875rem]">
              {y}
            </span>
          ))}
        </div>
        <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {[...cells].reverse().map((y) =>
            cells.map((x) => {
              const score = x * y;
              const level = score >= 15 ? 4 : score >= 9 ? 3 : score >= 5 ? 2 : 1;
              const here = at(x, y);
              return (
                <div
                  key={`${x}-${y}`}
                  className={cn("relative flex aspect-[2/1] min-h-8 flex-wrap content-start gap-1 rounded-[2px] p-1", level === 4 ? "bg-danger/45" : level === 3 ? "bg-danger/28" : level === 2 ? "bg-danger/14" : "bg-accent/50")}
                  onPointerEnter={(event) => {
                    const cell = event.currentTarget.getBoundingClientRect();
                    const wrap = event.currentTarget.closest("[data-matrix]")?.getBoundingClientRect() ?? cell;
                    setHover({ x, y, px: cell.left - wrap.left + cell.width / 2, py: cell.top - wrap.top });
                  }}
                >
                  {here.map((item) => (
                    <button key={item.id} type="button" onClick={() => onSelect?.(item.id)} className="bg-background/80 hover:bg-background num rounded-[2px] px-1 text-[0.6875rem] font-medium">
                      {item.key}
                    </button>
                  ))}
                </div>
              );
            }),
          )}
        </div>
        <div />
        <div />
        <div className="grid" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {cells.map((x) => (
            <span key={x} className="num text-muted-foreground text-center text-[0.6875rem]">
              {x}
            </span>
          ))}
        </div>
        <div />
        <div />
        <div className="label-quiet text-muted-foreground text-center">{xLabel}</div>
      </div>
      <div data-matrix className="pointer-events-none absolute inset-0" />
      {hover ? (
        <ChartTip
          x={hover.px}
          y={hover.py}
          width={600}
          title={`${xLabel} ${hover.x} · ${yLabel} ${hover.y} · ${hover.x * hover.y}`}
          rows={at(hover.x, hover.y).length ? at(hover.x, hover.y).map((item) => ({ label: item.key, value: item.title })) : [{ label: "", value: "" }]}
        />
      ) : null}
    </div>
  );
}
