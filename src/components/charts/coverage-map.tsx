"use client";

import { useState } from "react";
import { ChartTip } from "@/components/charts/tip";
import { cn } from "@/lib/utils";

export interface CoverageCell {
  id: string;
  title: string;
  count: number;
}

/**
 * Criteria as a strip of squares, like a contribution graph: filled where evidence exists, an
 * outline where it is missing. Hover names the criterion and its evidence count.
 */
export function CoverageMap({ cells, className, onSelect }: { cells: CoverageCell[]; className?: string; onSelect?: (id: string) => void }) {
  const [hover, setHover] = useState<{ index: number; px: number; py: number } | null>(null);
  return (
    <div className={cn("relative", className)} onPointerLeave={() => setHover(null)}>
      <div className="flex flex-wrap gap-1" data-coverage>
        {cells.map((cell, index) => (
          <button
            key={cell.id}
            type="button"
            aria-label={`${cell.title}: ${cell.count}`}
            onClick={() => onSelect?.(cell.id)}
            onPointerEnter={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              const wrap = event.currentTarget.closest("[data-coverage]")?.getBoundingClientRect() ?? box;
              setHover({ index, px: box.left - wrap.left + box.width / 2, py: box.top - wrap.top });
            }}
            className={cn("size-4 rounded-[2px] border transition-colors", cell.count >= 2 ? "bg-ok border-ok" : cell.count === 1 ? "bg-ok/55 border-ok/55" : "border-border bg-transparent", hover?.index === index && "ring-2 ring-ring/50")}
          />
        ))}
      </div>
      {hover && cells[hover.index] ? <ChartTip x={hover.px} y={hover.py} width={600} rows={[{ label: cells[hover.index]!.title, value: cells[hover.index]!.count }]} /> : null}
    </div>
  );
}
