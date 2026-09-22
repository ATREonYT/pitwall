"use client";

import { FitColumns, PLANNED_FILL } from "@/components/charts/fit-columns";
import { fill, messages } from "@/lib/messages";
import { memberById } from "@/lib/season/derive";
import type { FitReport } from "@/lib/season/plan";
import type { Season } from "@/lib/season/types";
import { cn } from "@/lib/utils";

const pb = messages.screens.plan.playbook;

/** What a plan adds and whether it fits, in sentences first and the chart after. */
export function FitSummary({ season, report }: { season: Season; report: FitReport }) {
  const f = pb.fit;
  const capacity = report.weeks[0]?.capacity ?? 0;
  const busiest = [...report.over].sort((a, b) => b.hours - a.hours)[0];
  const lines = [
    report.count === 1 ? fill(f.addsOne, { hours: report.hours, from: report.firstWeek }) : fill(f.adds, { count: report.count, hours: report.hours, from: report.firstWeek, to: report.lastWeek }),
    report.over.length === 0 ? fill(f.fits, { hours: capacity }) : report.over.length === 1 ? fill(f.overOne, { week: busiest!.week, needed: Math.round(busiest!.hours), hours: capacity }) : fill(f.over, { count: report.over.length, hours: capacity, week: busiest!.week, needed: Math.round(busiest!.hours) }),
    ...report.heavy.slice(0, 2).map((entry) => fill(f.heavy, { name: memberById(season, entry.memberId)?.name ?? "", hours: Math.round(entry.hours), week: entry.week })),
    ...(report.tight.length > 0 ? [fill(f.tight, { count: report.tight.length })] : []),
  ];
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-1 text-[0.8125rem] leading-relaxed">
        {lines.map((line, index) => (
          <li key={line} className={cn(index === 0 ? "text-foreground" : "text-muted-foreground")}>
            {line}
          </li>
        ))}
      </ul>
      <FitColumns
        weeks={report.weeks}
        labels={{
          title: f.chart,
          existing: f.existing,
          added: f.added,
          capacity: f.capacity,
          week: (week) => fill(f.week, { week }),
          weekLong: (week) => fill(f.weekLong, { week }),
          hours: (hours) => fill(f.hoursValue, { hours }),
        }}
      />
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.6875rem]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-[3px]" style={{ background: PLANNED_FILL }} aria-hidden="true" />
          {f.existing}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bg-brand inline-block size-2.5 rounded-[3px]" aria-hidden="true" />
          {f.added}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bg-foreground inline-block h-px w-3.5" aria-hidden="true" />
          {f.capacity}
        </span>
      </div>
    </div>
  );
}
