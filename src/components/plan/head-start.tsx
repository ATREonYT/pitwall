"use client";

import { useMemo, useState } from "react";
import { Circle, CircleCheck, CircleDot, CircleSlash, Rocket } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fill, messages } from "@/lib/messages";
import { addDays, memberById, shortDate, todayDate } from "@/lib/season/derive";
import { HEAD_START_DAYS, headStart, playCopy, type HeadStartItem } from "@/lib/season/plan";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const h = messages.screens.plan.headStart;
const c = messages.screens.plan.calendar;

/** "today", "tomorrow", "in 4 days": when a planned step is due, the way the calendar says it. */
function when(days: number): string {
  if (days <= 0) return c.today;
  if (days === 1) return c.tomorrow;
  return fill(c.inDays, { count: days });
}

/** The mark beside a step; its words sit at the end of the row, so the mark itself is silent. */
function Mark({ item }: { item: HeadStartItem }) {
  const Icon = { done: CircleCheck, planned: CircleDot, missing: Circle, skipped: CircleSlash }[item.status];
  return <Icon className={cn("mt-0.5 size-4 shrink-0", item.status === "done" ? "text-ok" : item.status === "planned" ? "text-brand-foreground" : "text-muted-foreground")} aria-hidden="true" />;
}

/**
 * A head start for a team at the start of its season: the few steps that teams that do well begin
 * in their first weeks, long before the plan's own dates, each with why it pays to start early.
 * A manager puts the missing ones in the plan in one press; they land on the calendar with a date
 * and an owner. Once all are planned or done it folds to one line, so it never nags.
 */
export function HeadStart({ className, folded = false }: { className?: string; /** Starts with the steps folded away, on a screen that is about more than this. */ folded?: boolean }) {
  const season = useSeason((state) => state.season);
  const planPlays = useSeason((state) => state.planPlays);
  const open = useUi((state) => state.open);
  const items = useMemo(() => headStart(season), [season]);
  const missing = items.filter((item) => item.status === "missing");
  // Open while there is something to plan, folded once there is not, unless someone chose otherwise.
  // Worked out on every render, because a team's season can arrive after the first one.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const shown = chosen ?? (missing.length > 0 && !folded);
  const manager = season.members.find((member) => member.id === season.me)?.role === "manager";
  const today = todayDate(season);
  const settled = items.length - missing.length;

  const plan = () => {
    const report = planPlays(
      missing.map((item) => item.play.id),
      HEAD_START_DAYS,
    );
    toast.success(fill(h.planned, { count: report.count }));
    // Keep the list open, so the dates and owners they were just given can be read.
    setChosen(true);
  };

  return (
    <section aria-labelledby="head-start-title" className={cn("bg-panel border-border/50 @container flex flex-col gap-3 rounded-xl border px-4 py-4", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Rocket className="text-brand-foreground size-4" aria-hidden="true" />
        <h2 id="head-start-title" className="section-title">
          {h.title}
        </h2>
        <span className="num text-muted-foreground text-xs">
          {settled}/{items.length}
        </span>
        <button type="button" onClick={() => setChosen(!shown)} aria-expanded={shown} aria-controls={shown ? "head-start-steps" : undefined} className="text-muted-foreground hover:text-foreground ml-auto rounded-md px-1.5 text-xs transition-colors">
          {shown ? h.hideAll : fill(h.showAll, { count: items.length })}
        </button>
      </div>
      <p className="text-muted-foreground max-w-[75ch] text-sm text-pretty">{missing.length === 0 ? fill(h.ahead, { count: items.length }) : h.lead}</p>

      {shown ? (
        <ul id="head-start-steps" className="grid gap-x-6 @2xl:grid-cols-2">
          {items.map((item) => {
            const copy = playCopy(item.play.id);
            const task = item.task;
            const status =
              item.status === "planned" && task
                ? fill(h.status.planned, { when: when(task.dueInDays), name: memberById(season, task.assigneeId)?.name ?? messages.workspace.unassigned })
                : item.status === "missing"
                  ? fill(h.aim, { when: shortDate(addDays(today, item.day)) })
                  : h.status[item.status];
            const body = (
              <>
                <Mark item={item} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={cn("row-title", item.status === "done" && "text-foreground/70")}>{copy?.title ?? item.play.id}</span>
                  <span className="text-muted-foreground text-xs text-pretty">{h.why[item.play.id as keyof typeof h.why]}</span>
                </span>
                <span className={cn("num shrink-0 text-right text-[0.6875rem]", item.status === "missing" ? "text-muted-foreground" : "text-foreground/80")}>{status}</span>
              </>
            );
            return (
              <li key={item.play.id} className="border-hairline border-t first:border-t-0 @2xl:[&:nth-child(2)]:border-t-0">
                {task ? (
                  <button type="button" onClick={() => open({ kind: "task", id: task.id })} className="hover:bg-accent/50 flex w-full items-start gap-3 rounded-lg px-2 py-2.5 text-left transition-colors">
                    {body}
                  </button>
                ) : (
                  <div className="flex items-start gap-3 px-2 py-2.5">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}

      {missing.length > 0 ? (
        manager ? (
          <Button size="sm" className="self-start" onClick={plan}>
            {missing.length === 1 ? h.planOne : fill(h.plan, { count: missing.length })}
          </Button>
        ) : (
          <p className="text-muted-foreground text-xs">{h.managers}</p>
        )
      ) : null}
    </section>
  );
}
