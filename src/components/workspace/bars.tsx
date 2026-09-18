import { cn } from "@/lib/utils";

export interface WorkloadRow {
  id: string;
  name: string;
  hours: number;
  blackout?: string;
}

/** Workload (SPEC §4.3): one bar per person, the overload line, blackouts greyed. */
export function WorkloadBars({ rows, limit, unassignedHours, labels }: { rows: WorkloadRow[]; limit: number; unassignedHours: number; labels: { hours: string; limit: string; unassigned: string; blackout: string } }) {
  const max = Math.max(limit * 1.6, ...rows.map((row) => row.hours), unassignedHours);
  const pct = (value: number) => `${Math.round((value / max) * 100)}%`;
  return (
    <div className="flex flex-col">
      {rows.map((row) => {
        const over = row.hours > limit;
        return (
          <div key={row.id} className="row-hairline grid grid-cols-[8rem_1fr_4rem] items-center gap-4 px-4 py-3 md:px-6">
            <span className="flex flex-col">
              <span className="truncate text-[13.5px] font-medium">{row.name}</span>
              {row.blackout ? <span className="text-muted-foreground text-xs">{labels.blackout} · {row.blackout}</span> : null}
            </span>
            <span className="relative block h-2.5 rounded-full bg-accent">
              <span className={cn("absolute inset-y-0 left-0 rounded-full", over ? "bg-danger" : "bg-brand", row.blackout && "opacity-50")} style={{ width: pct(row.hours) }} />
              <span className="bg-foreground/60 absolute inset-y-[-3px] w-px" style={{ left: pct(limit) }} title={labels.limit} aria-hidden="true" />
            </span>
            <span className={cn("num text-right text-sm", over ? "text-danger" : "text-muted-foreground")}>
              {row.hours} {labels.hours}
            </span>
          </div>
        );
      })}
      <div className="row-hairline grid grid-cols-[8rem_1fr_4rem] items-center gap-4 px-4 py-3 md:px-6">
        <span className="text-muted-foreground text-[13.5px]">{labels.unassigned}</span>
        <span className="relative block h-2.5 rounded-full bg-accent">
          <span className="bg-muted-foreground/60 absolute inset-y-0 left-0 rounded-full" style={{ width: pct(unassignedHours) }} />
        </span>
        <span className="num text-muted-foreground text-right text-sm">
          {unassignedHours} {labels.hours}
        </span>
      </div>
    </div>
  );
}
