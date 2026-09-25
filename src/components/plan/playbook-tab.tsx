"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, ChevronDown, ChevronRight, CircleDashed, CircleMinus, CircleDot, Ellipsis, Settings2, X } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PointsBars, type PointsRow } from "@/components/charts/points-bars";
import { FitSummary } from "@/components/plan/fit-summary";
import { SetupSheet } from "@/components/plan/setup-sheet";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { addDays, memberById, shortDate, todayDate } from "@/lib/season/derive";
import { PHASES, PLAY_WHERE, type AreaKey, type PhaseKey } from "@/lib/season/playbook";
import { coverage, playCopy, readiness, schedule, type PlayCoverage } from "@/lib/season/plan";
import { useSeason } from "@/lib/season/store";
import type { Season } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const pb = messages.screens.plan.playbook;
const book = messages.playbook;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

function StatusMark({ entry }: { entry: PlayCoverage }) {
  const label = entry.late ? pb.status.late : pb.status[entry.status];
  const icon =
    entry.status === "done" ? (
      <span className="bg-brand text-brand-ink flex size-4 items-center justify-center rounded-full">
        <Check className="size-2.5" strokeWidth={3.5} />
      </span>
    ) : entry.status === "planned" ? (
      <CircleDot className={cn("size-4", entry.late ? "text-warn" : "text-foreground/70")} />
    ) : entry.status === "skipped" ? (
      <CircleMinus className="text-muted-foreground/60 size-4" />
    ) : (
      <CircleDashed className={cn("size-4", entry.late ? "text-warn" : "text-muted-foreground")} />
    );
  return (
    <span role="img" aria-label={label} title={label} className="inline-flex">
      {icon}
    </span>
  );
}

function PlayRow({ entry, season, manager }: { entry: PlayCoverage; season: Season; manager: boolean }) {
  const planPlays = useSeason((state) => state.planPlays);
  const markPlay = useSeason((state) => state.markPlay);
  const open = useUi((state) => state.open);
  const reduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const copy = playCopy(entry.play.id);
  const today = todayDate(season);
  const openTask = entry.tasks.find((task) => task.status !== "done") ?? entry.tasks[0];
  const owner = openTask ? memberById(season, openTask.assigneeId) : entry.milestone ? memberById(season, entry.milestone.ownerId) : undefined;
  const date = shortDate(addDays(today, entry.dueInDays));
  const marked = season.playbook.marks[entry.play.id];

  const plan = () => {
    planPlays([entry.play.id]);
    const task = useSeason.getState().season.tasks.find((candidate) => candidate.playId === entry.play.id && candidate.status !== "done");
    if (task) toast.success(fill(pb.fit.plannedOne, { name: memberById(useSeason.getState().season, task.assigneeId)?.name ?? messages.workspace.unassigned, date: shortDate(addDays(today, task.dueInDays)) }));
  };

  return (
    <li className="row-item flex flex-col">
      <div className="flex min-h-11 items-center gap-3 px-3 py-1.5">
        <StatusMark entry={entry} />
        <button type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} className="group flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left">
          <span className={cn("row-title truncate", entry.status === "skipped" && "text-muted-foreground line-through decoration-1", entry.status === "done" && "text-foreground/75")}>{copy?.title ?? entry.play.id}</span>
          {entry.play.tier !== "core" ? <Pill className="hidden shrink-0 sm:inline-flex">{book.tiers[entry.play.tier]}</Pill> : null}
          <ChevronDown className={cn("text-muted-foreground/60 size-3.5 shrink-0 transition-transform duration-200", expanded && "rotate-180")} aria-hidden="true" />
        </button>
        <span className="flex shrink-0 items-center gap-2">
          {entry.status === "planned" ? (
            <>
              {owner ? <Who name={owner.name} /> : null}
              <span className={cn("num hidden text-xs sm:inline", entry.late ? "text-warn" : "text-muted-foreground")}>{fill(pb.due, { date })}</span>
              {openTask ? (
                <Button variant="ghost" size="xs" onClick={() => open({ kind: "task", id: openTask.id })}>
                  {pb.open}
                </Button>
              ) : entry.milestone ? (
                <Button variant="ghost" size="xs" onClick={() => open({ kind: "milestone", id: entry.milestone!.id })}>
                  {pb.open}
                </Button>
              ) : null}
            </>
          ) : entry.status === "missing" ? (
            <>
              <span className={cn("num hidden text-xs sm:inline", entry.late ? "text-warn" : "text-muted-foreground")}>{fill(pb.should, { date })}</span>
              <Button variant="outline" size="xs" onClick={plan}>
                {pb.planIt}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-xs" aria-label={`${pb.markDone}, ${pb.skip}`} className="text-muted-foreground">
                    <Ellipsis />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-40">
                  <DropdownMenuItem onClick={() => markPlay(entry.play.id, "done")}>
                    <Check />
                    {pb.markDone}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => markPlay(entry.play.id, "skip")}>
                    <X />
                    {pb.skip}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <span className="text-muted-foreground text-xs">{pb.status[entry.status]}</span>
              {marked && manager ? (
                <Button variant="ghost" size="xs" onClick={() => markPlay(entry.play.id, null)}>
                  {pb.undo}
                </Button>
              ) : null}
            </>
          )}
        </span>
      </div>
      <AnimatePresence initial={false}>
        {expanded && copy ? (
          <motion.div
            key="detail"
            initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, height: "auto" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <dl className="next-move-facts mx-3 mb-3 ml-10 border-t-0 pt-0">
              <div>
                <dt>{messages.screens.today.focus.why}</dt>
                <dd>{copy.why}</dd>
              </div>
              <div>
                <dt>{messages.screens.today.focus.doneLooks}</dt>
                <dd>{copy.done}</dd>
              </div>
              {PLAY_WHERE[entry.play.id] ? (
                <div>
                  <dt className="sr-only">{pb.open}</dt>
                  <dd>
                    <Link href={PLAY_WHERE[entry.play.id]!} className="text-foreground inline-flex items-center gap-1 text-xs font-medium underline-offset-4 hover:underline">
                      {pb.open}
                      <ArrowRight className="size-3" aria-hidden="true" />
                    </Link>
                  </dd>
                </div>
              ) : null}
            </dl>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </li>
  );
}

/** One phase: its steps under a heading that folds. A phase with nothing left starts folded, so the page leads with what is left. */
function PhaseGroup({ phase, entries, season, manager }: { phase: PhaseKey; entries: PlayCoverage[]; season: Season; manager: boolean }) {
  const reduced = useReducedMotion();
  const finished = entries.filter((entry) => entry.status === "done").length;
  const total = entries.filter((entry) => entry.status !== "skipped").length;
  const complete = entries.every((entry) => entry.status === "done" || entry.status === "skipped");
  const [open, setOpen] = useState(!complete);
  const id = `phase-${phase}`;
  return (
    <section aria-labelledby={`${id}-title`} className="work-section flex flex-col gap-2">
      <div className="flex h-8 items-center gap-2.5 px-1">
        <h2 id={`${id}-title`} className="section-title">
          <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls={id} className="hover:text-foreground/80 -ml-1 flex items-center gap-1.5 rounded-md px-1 py-0.5 text-left transition-colors">
            <ChevronRight className={cn("text-muted-foreground size-3.5 shrink-0 transition-transform duration-200", open && "rotate-90")} aria-hidden="true" />
            {book.phases[phase].title}
          </button>
        </h2>
        {complete ? (
          <span className="text-muted-foreground flex items-center gap-1 text-xs">
            <Check className="size-3" aria-hidden="true" />
            {pb.status.done}
          </span>
        ) : null}
        <span className="num text-muted-foreground ml-auto text-xs">{fill(pb.phaseCount, { done: finished, total })}</span>
      </div>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={id}
            key="body"
            initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, height: "auto" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="section-body p-1">
              <p className="text-muted-foreground px-3 pt-2 pb-1 text-xs leading-relaxed text-pretty">{book.phases[phase].blurb}</p>
              <ul className="flex flex-col">
                {entries.map((entry) => (
                  <PlayRow key={entry.play.id} entry={entry} season={season} manager={manager} />
                ))}
              </ul>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}

/**
 * The playbook as a view of the plan: every step the season asks for, phase by phase, each
 * marked done, planned, not planned or left out. A missing step is planned in one click and lands
 * on the right person's list with a date; the whole gap is planned at once after seeing how it
 * fits the team's hours. The bars say where the points are and filter the list by area.
 */
export function PlaybookTab() {
  const season = useSeason((state) => state.season);
  const planPlays = useSeason((state) => state.planPlays);
  const setStretch = useSeason((state) => state.setStretch);
  const reduced = useReducedMotion();
  const [area, setArea] = useState<AreaKey | null>(null);
  const [pending, setPending] = useState<string[] | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  // `?setup=1` arrives from Today when a new team has not planned its season yet.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("setup") === "1") setSetupOpen(true);
  }, []);
  // Each opening starts from what the season says now, not from the last time the sheet was open.
  const [setupRound, setSetupRound] = useState(0);
  const manager = season.members.find((member) => member.id === season.me)?.role === "manager";

  const cover = coverage(season);
  const missing = cover.filter((entry) => entry.status === "missing").map((entry) => entry.play.id);
  const counted = cover.filter((entry) => entry.status !== "skipped" && entry.play.id !== "race-day");
  const doneCount = counted.filter((entry) => entry.status === "done").length;
  const plannedCount = counted.filter((entry) => entry.status === "planned").length;
  const rows: PointsRow[] = readiness(season).map((entry) => ({ key: entry.area, label: book.areas[entry.area], points: entry.points, total: entry.total, done: entry.done, planned: entry.planned }));
  const preview = pending ? schedule(season, pending) : null;
  const insight = book.insights[(season.team.week - 1 + book.insights.length) % book.insights.length];
  const groups = PHASES.map((phase) => ({ phase, entries: cover.filter((entry) => entry.play.phase === phase && (!area || entry.play.area === area)) })).filter((group) => group.entries.length > 0);

  const confirm = () => {
    if (!pending) return;
    const report = planPlays(pending);
    setPending(null);
    toast.success(fill(pb.fit.planned, { count: report.count }));
  };

  return (
    <div className="flex flex-col gap-(--screen-gap)">
      <div data-tour="playbook" className="grid gap-4 xl:grid-cols-[minmax(0,1.9fr)_minmax(17rem,1fr)] [&>*]:min-w-0">
        <Section label={pb.points}>
          <PointsBars
            rows={rows}
            selected={area}
            onSelect={(key) => setArea((current) => (current === key ? null : (key as AreaKey)))}
            labels={{
              done: pb.legend.done,
              planned: pb.legend.planned,
              missing: pb.legend.missing,
              points: (points) => fill(pb.pts, { points }),
              steps: (row) => (row.planned > 0 ? fill(pb.stepsPlanned, { done: row.done, total: row.total, planned: row.planned }) : fill(pb.steps, { done: row.done, total: row.total })),
              note: pb.pointsNote,
            }}
            className="pt-2"
          />
        </Section>
        <div className="flex flex-col gap-4">
          <div className="bg-panel border-border/50 flex flex-col gap-3 rounded-xl border px-4 py-3.5">
            <div className="flex items-baseline gap-2">
              <span className="metric">{doneCount}</span>
              <span className="text-muted-foreground text-sm">{fill(pb.summaryOf, { total: counted.length })}</span>
            </div>
            <p className="text-muted-foreground text-xs leading-relaxed">{fill(pb.summaryDetail, { planned: plannedCount, missing: missing.length })}</p>
            <div className="flex flex-wrap gap-2">
              {manager && missing.length > 0 ? (
                <Button size="sm" onClick={() => setPending(missing)} aria-expanded={Boolean(pending)}>
                  {missing.length === 1 ? pb.planAllOne : fill(pb.planAll, { count: missing.length })}
                </Button>
              ) : missing.length === 0 ? (
                <span className="text-muted-foreground inline-flex h-8 items-center text-xs">{pb.nothingMissing}</span>
              ) : null}
              {manager ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSetupRound((round) => round + 1);
                    setSetupOpen(true);
                  }}
                >
                  <Settings2 />
                  {pb.setup}
                </Button>
              ) : null}
            </div>
            <label className="flex items-center justify-between gap-3 pt-1 text-xs">
              <span className="text-muted-foreground">{pb.stretch}</span>
              <Switch checked={season.playbook.stretch} onCheckedChange={setStretch} aria-label={pb.stretch} />
            </label>
          </div>
          <div className="flex flex-col gap-1.5 px-1">
            <span className="col-head">{pb.insight}</span>
            <p className="text-[0.8125rem] leading-relaxed text-pretty">{insight}</p>
          </div>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {pending && preview ? (
          <motion.section
            key="fit"
            aria-labelledby="fit-title"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="bg-panel border-border flex flex-col gap-4 rounded-xl border px-4 py-4 shadow-[var(--shadow-md)] md:px-5"
          >
            <h2 id="fit-title" className="section-title">
              {pb.fit.title}
            </h2>
            <FitSummary season={season} report={preview.report} />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={confirm}>
                {preview.report.count === 1 ? pb.fit.confirmOne : pb.fit.confirm}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setPending(null)}>
                {pb.fit.cancel}
              </Button>
            </div>
          </motion.section>
        ) : null}
      </AnimatePresence>

      {area ? (
        <div className="flex items-center gap-2 px-1 text-xs">
          <span className="text-muted-foreground">{fill(pb.filtered, { area: book.areas[area] })}</span>
          <button type="button" onClick={() => setArea(null)} className="text-foreground/80 hover:text-foreground underline-offset-4 hover:underline">
            {pb.clear}
          </button>
        </div>
      ) : null}

      <div className="flex flex-col gap-(--screen-gap)">
        {groups.map(({ phase, entries }) => (
          <PhaseGroup key={phase} phase={phase} entries={entries} season={season} manager={manager} />
        ))}
      </div>
      {groups.length === 0 ? <p className="text-muted-foreground px-1 text-sm">{pb.empty}</p> : null}

      <SetupSheet key={setupRound} open={setupOpen} onOpenChange={setSetupOpen} />
    </div>
  );
}
