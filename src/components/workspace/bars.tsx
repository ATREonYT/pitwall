"use client";

import { useState } from "react";
import { ChartTip } from "@/components/charts/tip";
import { Who } from "@/components/workspace/status";
import { cn } from "@/lib/utils";

export interface LoadTask {
  id: string;
  key: string;
  title: string;
  hours: number;
}

export interface LoadRow {
  id: string;
  name: string;
  role: string;
  tasks: LoadTask[];
  blackout?: string;
}

/**
 * Open hours per person as one bar made of task blocks (2px gaps), against the overload limit.
 * Hover a block for the task, click to open it. The unassigned pile is a row like the others.
 */
export function WorkloadBars({ rows, limit, unassigned, labels, onSelectTask }: { rows: LoadRow[]; limit: number; unassigned: LoadTask[]; labels: { limit: (hours: number) => string; total: (hours: number) => string; unassigned: string; blackout: string; none: string; perTask: (hours: number) => string }; onSelectTask?: (id: string) => void }) {
  const [hover, setHover] = useState<{ rowId: string; task: LoadTask; px: number; py: number } | null>(null);
  const sum = (tasks: LoadTask[]) => tasks.reduce((total, task) => total + task.hours, 0);
  const max = Math.max(limit * 1.3, ...rows.map((row) => sum(row.tasks)), sum(unassigned), 1);
  const all = [...rows, { id: "unassigned", name: labels.unassigned, role: "", tasks: unassigned }];
  return (
    <div className="relative" data-workload onPointerLeave={() => setHover(null)}>
      {all.map((row) => {
        const total = sum(row.tasks);
        const over = row.id !== "unassigned" && total > limit;
        return (
          <div key={row.id} className="row-item hover:bg-accent/40 grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 px-3 py-2.5 md:grid-cols-[11rem_1fr_4rem]">
            <div className="flex min-w-0 items-center gap-2">
              {row.id === "unassigned" ? <span className="border-muted-foreground/60 inline-flex size-5 shrink-0 rounded-full border border-dashed" aria-hidden="true" /> : <Who name={row.name} />}
              <div className="min-w-0">
                <div className="truncate text-[0.8125rem] font-medium">{row.name}</div>
                <div className="text-muted-foreground truncate text-[0.6875rem]">{row.blackout ? `${labels.blackout} ${row.blackout}` : row.role}</div>
              </div>
            </div>
            <div className="relative h-5">
              <div className="absolute inset-y-0 left-0 flex w-full items-center gap-0.5">
                {row.tasks.length === 0 ? <span className="text-muted-foreground text-xs">{labels.none}</span> : null}
                {row.tasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    aria-label={`${task.key} ${task.title}: ${labels.perTask(task.hours)}`}
                    onClick={() => onSelectTask?.(task.id)}
                    onPointerEnter={(event) => {
                      const box = event.currentTarget.getBoundingClientRect();
                      const wrap = event.currentTarget.closest("[data-workload]")?.getBoundingClientRect() ?? box;
                      setHover({ rowId: row.id, task, px: box.left - wrap.left + box.width / 2, py: box.top - wrap.top });
                    }}
                    className={cn("h-3.5 rounded-full transition-opacity", row.id === "unassigned" ? "bg-muted-foreground/60" : over ? "bg-danger" : "bg-cat-1", hover?.task.id === task.id ? "opacity-100" : "opacity-85")}
                    style={{ width: `${(task.hours / max) * 100}%`, minWidth: 6 }}
                  />
                ))}
              </div>
              {row.id !== "unassigned" ? <span className="bg-warn absolute top-0 bottom-0 w-px" style={{ left: `${(limit / max) * 100}%` }} aria-hidden="true" /> : null}
            </div>
            <span className={cn("num text-right text-xs", over ? "text-danger" : "text-muted-foreground")}>{labels.total(total)}</span>
          </div>
        );
      })}
      <div className="text-muted-foreground flex items-center gap-2 px-3 py-2 text-[0.6875rem]">
        <span className="bg-warn inline-block h-3 w-px" aria-hidden="true" />
        {labels.limit(limit)}
      </div>
      {hover ? <ChartTip x={hover.px} y={hover.py} width={1000} title={hover.task.key} rows={[{ label: hover.task.title, value: labels.perTask(hover.task.hours), color: "var(--cat-1)" }]} className="-translate-y-full" /> : null}
    </div>
  );
}
