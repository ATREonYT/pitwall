"use client";

import { useState } from "react";
import { ChartTip } from "@/components/charts/tip";
import { fill, messages } from "@/lib/messages";
import { addDays, shortDate, todayDate, weekStart } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { cn } from "@/lib/utils";

const t = messages.screens.today;

/**
 * The season on one line: two countdowns in the display face, then every week as a cell with its
 * milestone ticks, the current week lit. Hover a week for its dates and what is due.
 */
export function SeasonStrip({ className }: { className?: string }) {
  const season = useSeason((state) => state.season);
  const [hover, setHover] = useState<{ week: number; px: number } | null>(null);
  const { team } = season;
  const today = todayDate(season);
  const eventDate = addDays(today, team.event.daysOut);
  const deadlineDate = addDays(today, team.event.deadlineDaysOut);
  const weeks = Array.from({ length: team.totalWeeks }, (_, i) => i + 1);
  const dueIn = (week: number) => season.milestones.filter((m) => (m.point ? m.start === week : m.end === week));

  return (
    <div className={cn("grid gap-4 border-b px-4 py-3 md:grid-cols-[auto_1fr] md:items-end md:gap-8 md:px-5", className)}>
      <div className="flex gap-6">
        <Countdown label={`${t.strip.event} · ${team.event.name}`} days={team.event.daysOut} date={shortDate(eventDate)} tone={team.event.daysOut <= 7 ? "danger" : "default"} />
        <Countdown label={t.strip.deadline} days={team.event.deadlineDaysOut} date={shortDate(deadlineDate)} tone={team.event.deadlineDaysOut <= 7 ? "danger" : "brand"} />
      </div>
      <div className="relative min-w-0" onPointerLeave={() => setHover(null)}>
        <div className="flex items-end gap-0.5" data-strip>
          {weeks.map((week) => {
            const due = dueIn(week);
            const state = week < team.week ? "past" : week === team.week ? "now" : "future";
            const critical = due.some((m) => m.critical);
            return (
              <button
                key={week}
                type="button"
                aria-label={`${fill(t.strip.week, { week })}: ${due.map((m) => m.title).join(", ") || t.strip.none}`}
                onPointerEnter={(event) => {
                  const box = event.currentTarget.getBoundingClientRect();
                  const wrap = event.currentTarget.closest("[data-strip]")?.getBoundingClientRect() ?? box;
                  setHover({ week, px: box.left - wrap.left + box.width / 2 });
                }}
                onFocus={(event) => {
                  const box = event.currentTarget.getBoundingClientRect();
                  const wrap = event.currentTarget.closest("[data-strip]")?.getBoundingClientRect() ?? box;
                  setHover({ week, px: box.left - wrap.left + box.width / 2 });
                }}
                className="group flex min-w-4 flex-1 flex-col items-center gap-1 outline-none"
              >
                <span className={cn("h-2 w-2 rotate-45 rounded-[1px] transition-colors", due.length === 0 ? "bg-transparent" : critical ? "bg-brand" : "bg-muted-foreground/70")} aria-hidden="true" />
                <span className={cn("h-2.5 w-full rounded-[1px] transition-colors group-hover:opacity-100 group-focus-visible:ring-2 group-focus-visible:ring-ring", state === "past" ? "bg-brand/35" : state === "now" ? "bg-brand" : "bg-accent")} />
                <span className={cn("font-mono text-[10px] leading-none", state === "now" ? "text-foreground" : "text-muted-foreground")}>{week}</span>
              </button>
            );
          })}
        </div>
        {hover ? (
          <ChartTip
            x={hover.px}
            y={-4}
            width={800}
            title={`${fill(t.strip.week, { week: hover.week })} · ${fill(t.strip.weekOf, { from: shortDate(weekStart(season, hover.week)), to: shortDate(addDays(weekStart(season, hover.week), 6)) })}${hover.week === team.week ? ` · ${t.strip.now}` : ""}`}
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
    <div className="flex flex-col gap-1">
      <span className="label-mono text-muted-foreground">{label}</span>
      <span className={cn("font-display text-[40px] leading-none font-bold tracking-tight", tone === "danger" && "text-danger", tone === "brand" && "text-brand-foreground")}>T−{days}</span>
      <span className="num text-muted-foreground text-xs">{date}</span>
    </div>
  );
}
