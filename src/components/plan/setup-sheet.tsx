"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { FitSummary } from "@/components/plan/fit-summary";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Pill } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { todayDate } from "@/lib/season/derive";
import { PHASES, PLAYS } from "@/lib/season/playbook";
import { buildSetup, coverage, MIN_LEAD_DAYS, playCopy, type SetupInput } from "@/lib/season/plan";
import { useSeason } from "@/lib/season/store";
import type { Season } from "@/lib/season/types";
import { usePreviewMode } from "@/lib/workspace-navigation";
import { cn } from "@/lib/utils";

const s = messages.screens.plan.playbook.setupSheet;
const book = messages.playbook;
const DAY = 86_400_000;
const STEPS = ["stage", "dates", "time", "done", "review"] as const;
const CLASSES = ["Development", "Professional"] as const;

const iso = (date: Date) => date.toISOString().slice(0, 10);
const daysFrom = (season: Season, value: string) => Math.round((new Date(`${value}T00:00:00Z`).getTime() - todayDate(season).getTime()) / DAY);

/** The answers, started from what the season already says. */
function initial(season: Season) {
  const today = todayDate(season);
  return {
    stage: season.playbook.stage,
    eventName: season.team.event.name,
    eventDate: iso(new Date(today.getTime() + season.team.event.daysOut * DAY)),
    deadlineDate: iso(new Date(today.getTime() + season.team.event.deadlineDaysOut * DAY)),
    className: (CLASSES as readonly string[]).includes(season.team.className) ? season.team.className : "Development",
    hours: season.playbook.hoursPerWeek,
    stretch: season.playbook.stretch,
    done: new Set(coverage(season).filter((entry) => entry.status === "done").map((entry) => entry.play.id)),
  };
}

/**
 * Setting a season up from the playbook, in four questions and a look at the result: where the
 * team is, its dates, its time, and what is already behind it. A team starting out gets a whole
 * plan drawn back from its event; a team part of the way through keeps its own and gets the gaps.
 */
export function SetupSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const season = useSeason((state) => state.season);
  const setupSeason = useSeason((state) => state.setupSeason);
  const preview = usePreviewMode();
  const reduced = useReducedMotion();
  const [answers, setAnswers] = useState(() => initial(season));
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);


  const daysOut = daysFrom(season, answers.eventDate);
  const deadlineDaysOut = daysFrom(season, answers.deadlineDate);
  const dateError = !(daysOut >= 7) ? s.dates.tooSoon : !(deadlineDaysOut < daysOut && deadlineDaysOut >= MIN_LEAD_DAYS) ? s.dates.deadlineAfter : "";
  const input: SetupInput = { stage: answers.stage, eventName: answers.eventName, daysOut, deadlineDaysOut, className: answers.className, hoursPerWeek: answers.hours, stretch: answers.stretch, done: [...answers.done] };
  const current = STEPS[step]!;
  const result = useMemo(() => (current === "review" && !dateError ? buildSetup(season, input) : null), [current, dateError, season, JSON.stringify(input)]); // eslint-disable-line react-hooks/exhaustive-deps

  // A team's first setup replaces nothing, so what it planned before, like the head start, stays.
  const first = season.team.event.set === false;
  const keeps = answers.stage === "underway" || first;
  // What is already planned stays as it is when the plan is kept, so it cannot be ticked.
  const planned = keeps ? new Set(coverage(season).filter((entry) => entry.status === "planned").map((entry) => entry.play.id)) : new Set<string>();
  const shown = PLAYS.filter((play) => play.id !== "race-day" && (play.tier !== "stretch" || answers.stretch));

  const go = (next: number) => {
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

  const apply = () => {
    const report = setupSeason(input);
    toast.success(fill(s.applied, { count: report.count }));
    onOpenChange(false);
  };

  const field = "focus-visible:border-ring border-input bg-background h-10 w-full rounded-lg border px-3 text-sm outline-none transition-colors";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="gap-1 border-b px-5 py-4">
          <span className="label-quiet text-muted-foreground">{fill(s.progress, { n: step + 1, total: STEPS.length })}</span>
          <SheetTitle className="text-base font-semibold">{s.steps[current]}</SheetTitle>
          <SheetDescription className="text-muted-foreground text-xs leading-relaxed">{s.description}</SheetDescription>
          <div className="flex gap-1 pt-2" aria-hidden="true">
            {STEPS.map((key, index) => (
              <span key={key} className={cn("h-1 flex-1 rounded-full transition-colors duration-200", index <= step ? "bg-foreground" : "bg-hairline")} />
            ))}
          </div>
        </SheetHeader>

        <div className="relative flex-1 overflow-y-auto overflow-x-hidden">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={current}
              custom={direction}
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: 14 * direction }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: -10 * direction }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="flex flex-col gap-4 px-5 py-5"
            >
              {current === "stage" ? (
                <fieldset className="flex flex-col gap-2.5">
                  <legend className="mb-2 text-sm font-medium">{s.stage.question}</legend>
                  {(["starting", "underway"] as const).map((key) => (
                    <label key={key} className={cn("hover:bg-accent/50 flex cursor-pointer gap-3 rounded-xl border px-4 py-3.5 transition-colors", answers.stage === key ? "border-foreground/70 bg-accent/40" : "border-border")}>
                      <input
                        type="radio"
                        name="stage"
                        value={key}
                        checked={answers.stage === key}
                        onChange={() =>
                          setAnswers((value) => ({
                            ...value,
                            stage: key,
                            done: key === "starting" ? new Set<string>() : initial(season).done,
                          }))
                        }
                        className="accent-foreground mt-1 size-4 shrink-0"
                      />
                      <span className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium">{s.stage[key]}</span>
                        <span className="text-muted-foreground text-xs leading-relaxed">{s.stage[`${key}Body` as const]}</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              ) : null}

              {current === "dates" ? (
                <div className="flex flex-col gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium">{s.dates.eventName}</span>
                    <input value={answers.eventName} onChange={(event) => setAnswers((value) => ({ ...value, eventName: event.target.value }))} className={field} />
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium">{s.dates.eventDate}</span>
                      <input type="date" value={answers.eventDate} min={iso(new Date(todayDate(season).getTime() + 7 * DAY))} onChange={(event) => setAnswers((value) => ({ ...value, eventDate: event.target.value }))} className={cn(field, "num")} />
                      {daysOut >= 7 ? <span className="text-muted-foreground text-xs">{fill(s.dates.weeks, { weeks: Math.round(daysOut / 7) })}</span> : null}
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium">{s.dates.deadline}</span>
                      <input type="date" value={answers.deadlineDate} onChange={(event) => setAnswers((value) => ({ ...value, deadlineDate: event.target.value }))} className={cn(field, "num")} />
                      <span className="text-muted-foreground text-xs">{s.dates.deadlineHint}</span>
                    </label>
                  </div>
                  <fieldset className="flex flex-col gap-1.5">
                    <legend className="mb-1.5 text-xs font-medium">{s.dates.class}</legend>
                    <div className="bg-muted inline-flex self-start rounded-lg p-0.5">
                      {CLASSES.map((key) => (
                        <label key={key} className={cn("cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors", answers.className === key ? "bg-background shadow-[var(--shadow-xs)]" : "text-muted-foreground hover:text-foreground")}>
                          <input type="radio" name="class" value={key} checked={answers.className === key} onChange={() => setAnswers((value) => ({ ...value, className: key }))} className="sr-only" />
                          {s.dates.classes[key]}
                        </label>
                      ))}
                    </div>
                    <span className="text-muted-foreground text-xs leading-relaxed">{s.dates.classHint}</span>
                  </fieldset>
                  {dateError ? (
                    <p role="alert" className="text-danger text-xs">
                      {dateError}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {current === "time" ? (
                <div className="flex flex-col gap-5">
                  <label className="flex flex-col gap-2">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-medium">{s.time.hours}</span>
                      <span className="num text-sm">{fill(s.time.hoursValue, { hours: answers.hours })}</span>
                    </span>
                    <input type="range" min={2} max={12} step={1} value={answers.hours} onChange={(event) => setAnswers((value) => ({ ...value, hours: Number(event.target.value) }))} className="accent-foreground w-full" />
                    <span className="text-muted-foreground text-xs leading-relaxed">{s.time.hint}</span>
                  </label>
                  <label className="flex items-start justify-between gap-4 rounded-xl border px-4 py-3.5">
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium">{s.time.stretch}</span>
                      <span className="text-muted-foreground text-xs leading-relaxed">{s.time.stretchHint}</span>
                    </span>
                    <Switch checked={answers.stretch} onCheckedChange={(stretch) => setAnswers((value) => ({ ...value, stretch }))} aria-label={s.time.stretch} className="mt-0.5" />
                  </label>
                </div>
              ) : null}

              {current === "done" ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-medium">{s.done.question}</p>
                    <span className="num text-muted-foreground shrink-0 text-xs">{fill(s.done.count, { count: answers.done.size })}</span>
                  </div>
                  {keeps && planned.size > 0 ? <p className="text-muted-foreground -mt-1 text-xs">{s.done.hint}</p> : null}
                  {PHASES.map((phase) => {
                    const plays = shown.filter((play) => play.phase === phase);
                    if (plays.length === 0) return null;
                    return (
                      <fieldset key={phase} className="flex flex-col">
                        <legend className="col-head mb-1 px-1">{book.phases[phase].title}</legend>
                        {plays.map((play) => {
                          const locked = planned.has(play.id);
                          const id = `setup-${play.id}`;
                          return (
                            <label key={play.id} htmlFor={id} className={cn("flex min-h-9 items-center gap-2.5 rounded-lg px-1.5 text-[0.875rem]", locked ? "text-muted-foreground" : "hover:bg-accent/50 cursor-pointer")}>
                              <Checkbox
                                id={id}
                                disabled={locked}
                                checked={answers.done.has(play.id)}
                                onCheckedChange={(checked) =>
                                  setAnswers((value) => {
                                    const done = new Set(value.done);
                                    if (checked) done.add(play.id);
                                    else done.delete(play.id);
                                    return { ...value, done };
                                  })
                                }
                                className="size-4 rounded-[5px]"
                              />
                              <span className="min-w-0 flex-1 truncate">{playCopy(play.id)?.title}</span>
                              {locked ? <Pill>{s.done.planned}</Pill> : null}
                            </label>
                          );
                        })}
                      </fieldset>
                    );
                  })}
                </div>
              ) : null}

              {current === "review" ? (
                result ? (
                  <div className="flex flex-col gap-4">
                    <p className={cn("rounded-lg px-3 py-2.5 text-xs leading-relaxed", keeps ? "bg-accent/60 text-foreground" : "bg-warn-dim text-foreground")}>
                      {answers.stage === "underway" ? s.review.underway : first ? s.review.first : preview ? s.review.startingPreview : s.review.starting}
                    </p>
                    <FitSummary season={result.season} report={result.report} />
                  </div>
                ) : (
                  <p role="alert" className="text-danger text-sm">
                    {dateError}
                  </p>
                )
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-2 border-t px-5 py-3">
          {step > 0 ? (
            <Button variant="ghost" size="sm" onClick={() => go(step - 1)}>
              <ArrowLeft />
              {s.back}
            </Button>
          ) : null}
          <span className="ml-auto" />
          {current === "review" ? (
            <Button size="sm" onClick={apply} disabled={!result}>
              {s.apply}
            </Button>
          ) : (
            <Button size="sm" onClick={() => go(step + 1)} disabled={current === "dates" && Boolean(dateError)}>
              {s.next}
              <ArrowRight />
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
