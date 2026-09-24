"use client";

import { useState } from "react";
import { ChartTip } from "@/components/charts/tip";
import { fill, messages } from "@/lib/messages";
import { addDays, isUnplanned, monthName, shortDate, todayDate, weekStart } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import Link, { useRouter } from "@/lib/workspace-navigation";
import { cn } from "@/lib/utils";

const t = messages.screens.today;

/**
 * The season on one line: two countdowns, then a week per cell with its milestones marked and the
 * current week lit. Months are named above so a week number means a date.
 */
const u = messages.screens.today.unplanned;

export function SeasonStrip({ className }: { className?: string }) {
  const router = useRouter();
  const season = useSeason((state) => state.season);
  const [hover, setHover] = useState<{ week: number; px: number } | null>(null);
  const { team } = season;
  const today = todayDate(season);
  const weeks = Array.from({ length: team.totalWeeks }, (_, i) => i + 1);
  const dueIn = (week: number) => season.milestones.filter((m) => (m.point ? m.start === week : m.end === week));
  const months: { week: number; label: string }[] = [];
  for (const week of weeks) {
    const label = monthName(weekStart(season, week));
    if (months.length === 0 || months[months.length - 1]!.label !== label) months.push({ week, label });
  }

  // Before the season is planned its dates are placeholders, so the strip asks for the real one.
  if (isUnplanned(season)) {
    return (
      <div data-tour="season-strip" className={cn("season-strip flex flex-wrap items-end gap-x-6 gap-y-2", className)}>
        <div className="flex flex-col gap-1.5">
          <span className="col-head">{u.event}</span>
          <span className="metric-sm text-muted-foreground">{u.notSet}</span>
        </div>
        <Link href="/app/plan?tab=playbook&setup=1" className="text-brand-foreground text-sm font-medium underline-offset-4 hover:underline">
          {u.set}
        </Link>
      </div>
    );
  }

  return (
    <div data-tour="season-strip" className={cn("season-strip flex flex-col gap-5 md:flex-row md:items-end md:gap-12", className)}>
      <div className="flex gap-10">
        <Countdown label={team.event.name} days={team.event.daysOut} date={shortDate(addDays(today, team.event.daysOut))} tone={team.event.daysOut <= 7 ? "danger" : "default"} />
        <Countdown label={t.strip.deadline} days={team.event.deadlineDaysOut} date={shortDate(addDays(today, team.event.deadlineDaysOut))} tone={team.event.deadlineDaysOut <= 7 ? "danger" : "brand"} />
      </div>
      <div className="relative min-w-0 flex-1" onPointerLeave={() => setHover(null)}>
        <div className="mb-1.5 hidden md:flex" data-strip>
          {weeks.map((week) => {
            const month = months.find((entry) => entry.week === week);
            return (
              <span key={week} className="label-mono text-muted-foreground/70 min-w-0 flex-1 truncate">
                {month ? month.label : ""}
              </span>
            );
          })}
        </div>
        <div className="flex gap-1" data-strip>
          {weeks.map((week) => {
            const due = dueIn(week);
            const state = week < team.week ? "past" : week === team.week ? "now" : "future";
            const critical = due.some((m) => m.critical);
            return (
              <button
                key={week}
                type="button"
                aria-label={`${fill(t.strip.week, { week })}: ${due.map((m) => m.title).join(", ") || t.strip.none}`}
                onClick={() => router.push("/app/plan?tab=timeline")}
                onPointerEnter={(event) => {
                  const box = event.currentTarget.getBoundingClientRect();
                  const wrap = event.currentTarget.closest("[data-strip]")?.parentElement?.getBoundingClientRect() ?? box;
                  setHover({ week, px: box.left - wrap.left + box.width / 2 });
                }}
                className="group flex min-w-0 flex-1 flex-col items-center gap-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className={cn("h-7 w-full rounded-md transition-colors", state === "past" ? "bg-brand/25" : state === "now" ? "bg-brand" : "bg-accent/70", "group-hover:brightness-125")} />
                <span className={cn("num text-[0.625rem] leading-none", state === "now" ? "text-foreground" : "text-muted-foreground/70")}>{week}</span>
                <span className={cn("h-1 w-1 rounded-full", due.length === 0 ? "bg-transparent" : critical ? "bg-brand-foreground" : "bg-muted-foreground")} aria-hidden="true" />
              </button>
            );
          })}
        </div>
        {hover ? (
          <ChartTip
            x={hover.px}
            y={-6}
            width={900}
            title={`${fill(t.strip.week, { week: hover.week })} · ${shortDate(weekStart(season, hover.week))}${hover.week === team.week ? ` · ${t.strip.now}` : ""}`}
            rows={dueIn(hover.week).length ? dueIn(hover.week).map((m) => ({ label: m.ownerRole, value: m.title, color: m.critical ? "var(--brand)" : "var(--muted-foreground)" })) : [{ label: "", value: t.strip.none }]}
            className="-translate-y-full"
          />
        ) : null}
      </div>
    </div>
  );
}

function Countdown({ label, days, date, tone }: { label: string; days: number; date: string; tone: "default" | "danger" | "brand" }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="col-head">{label}</span>
      <span className={cn("metric-xl", tone === "danger" && "text-danger", tone === "brand" && "text-brand-foreground")}>
        {days}
        <span className="text-muted-foreground ml-1.5 text-base font-normal">days</span>
      </span>
      <span className="num text-muted-foreground/70 text-xs">{date}</span>
    </div>
  );
}
