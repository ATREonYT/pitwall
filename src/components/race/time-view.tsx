"use client";

import { useMemo } from "react";
import { ArrowRight, ChevronRight, Timer, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/workspace/callout";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Section, SplitScreen } from "@/components/workspace/row";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { raceSummary, type RaceSummary, type Starter } from "@/lib/race/derive";
import { parseSeconds, secs, TARGET_RANGE, within } from "@/lib/race/format";
import { MASS_MARGIN_G, type Lever, type LeverKey } from "@/lib/race/model";
import { tipsForTriggers, type TipTrigger } from "@/lib/build/tips";
import { TipList } from "@/components/build/tip-list";
import { memberForRole } from "@/lib/season/plan";
import type { RoleKey } from "@/lib/season/playbook";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { replaceQuery } from "@/lib/season/url";

const t = messages.screens.race;
/** The rest of the gap behind a bar: a track, not a mark of its own. */
const TRACK = "color-mix(in oklab, var(--foreground) 9%, var(--panel))";
/** Who a change goes to: the people who make the car lighter and freer, the one who shapes it, the one who picks the starter. */
const ROLES: Record<LeverKey | "starter", RoleKey> = { mass: "manufacturing", drag: "design", friction: "manufacturing", starter: "manager" };

interface LeverCopy {
  key: LeverKey;
  title: string;
  short: string;
  body: string;
  task: string;
  savingS: number;
}

function copyFor(lever: Lever, summary: RaceSummary): LeverCopy {
  const version = summary.current?.version.name ?? "";
  const per = secs(lever.perUnitS);
  if (lever.key === "mass") {
    const change = lever.change.toFixed(1);
    return { key: lever.key, savingS: lever.savingS, title: t.levers.mass.title, short: t.levers.mass.short, body: fill(t.levers.mass.body, { change, limit: summary.minMassG.toFixed(1), margin: MASS_MARGIN_G.toFixed(1), per }), task: fill(t.levers.mass.task, { change, version }) };
  }
  if (lever.key === "drag") {
    return { key: lever.key, savingS: lever.savingS, title: t.levers.drag.title, short: t.levers.drag.short, body: fill(t.levers.drag.body, { change: lever.change.toFixed(3), per }), task: fill(t.levers.drag.task, { version }) };
  }
  return { key: lever.key, savingS: lever.savingS, title: t.levers.friction.title, short: t.levers.friction.short, body: fill(t.levers.friction.body, { per }), task: fill(t.levers.friction.task, { version }) };
}

/**
 * Puts a change on the plan as a task for whoever does that kind of work, in the testing
 * milestone, and once it is there says so instead of offering it twice.
 */
function PlanIt({ title, role }: { title: string; role: RoleKey }) {
  const season = useSeason((state) => state.season);
  const addTask = useSeason((state) => state.addTask);
  const open = useUi((state) => state.open);
  const existing = season.tasks.find((task) => task.title === title && task.status !== "done");
  if (existing) {
    return (
      <button type="button" onClick={() => open({ kind: "task", id: existing.id })} className="text-muted-foreground hover:text-foreground shrink-0 rounded-md px-1 text-xs underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 outline-none">
        {fill(t.inPlan, { key: existing.key })}
      </button>
    );
  }
  // Speed work belongs to testing; a season without that phase puts it on its last milestone.
  const milestone = season.milestones.find((entry) => entry.phase === "test") ?? season.milestones[season.milestones.length - 1];
  if (!milestone) return null;
  return (
    <Button
      size="xs"
      variant="outline"
      className="shrink-0"
      onClick={() => {
        const task = addTask({ title, milestoneId: milestone.id, assigneeId: memberForRole(season, role)?.id ?? null, estimateMin: 120, dueInDays: 7, priority: 3 });
        toast.success(fill(t.planned, { key: task.key }));
      }}
    >
      {t.plan}
    </Button>
  );
}

/**
 * What a change is worth. With time still to find, the bar is that gap and the fill is this
 * change's share of it; once under target, bars compare the changes with each other.
 */
function SavingBar({ savingS, scaleS, track }: { savingS: number; scaleS: number; track: boolean }) {
  const share = Math.max(0, Math.min(1, savingS / scaleS));
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-2.5 min-w-0 flex-1 gap-0.5" aria-hidden="true">
        <span className="bg-brand h-full min-w-1 rounded-r-[4px]" style={{ width: `${share * 100}%` }} />
        {track && share < 0.99 ? <span className="h-full flex-1 rounded-r-[4px]" style={{ background: TRACK }} /> : null}
      </div>
      <span className="num text-foreground w-16 shrink-0 text-right text-xs font-medium">{fill(t.saving, { time: secs(savingS) })}</span>
    </div>
  );
}

function TargetDialog({ targetS }: { targetS: number }) {
  const setRaceTarget = useSeason((state) => state.setRaceTarget);
  return (
    <QuickDialog
      trigger={
        <Button variant="link" size="xs" className="text-muted-foreground hover:text-foreground h-auto self-start px-0 font-normal">
          {t.changeTarget}
        </Button>
      }
      title={t.targetDialog.title}
      description={t.targetDialog.description}
      fields={[{ key: "target", label: t.targetDialog.field, initial: secs(targetS), required: true }]}
      submit={t.targetDialog.submit}
      onSubmit={(values) => {
        const value = parseSeconds(values.target ?? "");
        if (!within(value, TARGET_RANGE)) return t.targetDialog.invalid;
        setRaceTarget(Math.round(value * 1000) / 1000);
      }}
      success={(values) => fill(t.targetDialog.saved, { time: secs(parseSeconds(values.target ?? "") ?? Number.NaN) })}
    />
  );
}

/**
 * The Time view: the gap to the target, and where the next hundredth is. The car's changes are
 * ranked by what the model, fitted to this team's own runs, says each is worth; the starter sits
 * beside them because reaction is timed on its own.
 */
export function TimeView() {
  const season = useSeason((state) => state.season);
  const summary = useMemo(() => raceSummary(season), [season]);
  const { current, bestStarter, currentStarter } = summary;

  if (!current) {
    return (
      <SplitScreen main={<EmptyRow>{t.nextNone}</EmptyRow>} rail={null} />
    );
  }

  const rows = summary.levers.map((lever) => copyFor(lever, summary));
  const gap = summary.gapS;
  const scaleS = gap > 0 ? Math.max(gap, ...rows.map((row) => row.savingS)) : Math.max(...rows.map((row) => row.savingS), 0.001);
  // The two starters' figures as the card shows them, to the thousandth, and the saving from those
  // same figures, so the sum on the card adds up.
  const reaction = (starter: Starter) => Math.round((Number.isNaN(starter.gateS) ? starter.trainerS : starter.gateS) * 1000) / 1000;
  const starterSwap = bestStarter && currentStarter && summary.startSavingS > 0 ? { best: bestStarter, current: currentStarter, theirs: reaction(bestStarter), now: reaction(currentStarter) } : null;
  const top = rows[0];
  const next = starterSwap && summary.startSavingS > (top?.savingS ?? 0) ? fill(t.levers.starter.short, { name: starterSwap.best.name }) : top?.short;
  const event = season.team.event;
  // What the numbers point at, most pressing first: runs that wander, weight to lose, a slow start.
  const triggers: TipTrigger[] = [...(summary.loose ? (["looseRuns"] as const) : []), ...(summary.levers.some((lever) => lever.key === "mass") ? (["overMass"] as const) : []), ...(starterSwap ? (["slowStart"] as const) : [])];
  const checks = tipsForTriggers(triggers, 3);

  return (
    <SplitScreen
      main={
        <>
          <div data-tour="race">
          <StatStrip>
            <Stat label={t.best} value={secs(current.bestS)} unit="s">
              <span className="text-muted-foreground text-xs">{fill(t.bestOn, { version: current.version.name })}</span>
            </Stat>
            <Stat label={t.target} value={secs(summary.targetS)} unit="s">
              <TargetDialog targetS={summary.targetS} />
            </Stat>
            {gap > 0 ? (
              <Stat label={t.toFind} value={secs(gap)} unit="s">
                {event.daysOut > 0 ? <span className="text-muted-foreground text-xs">{fill(t.daysLeft, { days: event.daysOut, event: event.name })}</span> : null}
              </Stat>
            ) : (
              <Stat label={t.under} value={secs(-gap)} unit="s" tone="ok" />
            )}
          </StatStrip>
          </div>

          {next ? (
            <Callout icon={<Timer className="size-4" />}>
              <span className="font-medium">{fill(t.next, { lever: next })}</span>
            </Callout>
          ) : null}

          {summary.loose ? (
            <Callout tone="warn" icon={<TriangleAlert className="text-warn size-4" />}>
              <span className="font-medium">{t.loose.title}.</span> {fill(t.loose.body, { version: current.version.name, spread: secs(current.spreadS) })}
            </Callout>
          ) : null}

          <Section label={t.leversTitle} count={rows.length}>
            <div className="flex flex-col gap-1 px-2 pt-1 pb-2">
              <p className="text-muted-foreground text-xs text-pretty">
                {fill(t.leversNote, { version: current.version.name })} {gap > 0 ? fill(t.leversScale, { gap: secs(gap) }) : null}
              </p>
            </div>
            <ol className="flex flex-col">
              {rows.map((row, index) => (
                <li key={row.key} className="flex flex-col gap-2 rounded-lg px-2 py-3">
                  <div className="flex items-start gap-3">
                    <span className="num text-muted-foreground mt-px w-4 shrink-0 text-xs">{index + 1}</span>
                    <span className="row-title min-w-0 flex-1 text-pretty">{row.title}</span>
                    <PlanIt title={row.task} role={ROLES[row.key]} />
                  </div>
                  <div className="flex flex-col gap-2.5 pl-7">
                    <p className="text-muted-foreground text-[0.8125rem] leading-relaxed text-pretty">{row.body}</p>
                    <SavingBar savingS={row.savingS} scaleS={scaleS} track={gap > 0} />
                  </div>
                </li>
              ))}
            </ol>
          </Section>

          <details className="group px-1">
            <summary className="text-muted-foreground hover:text-foreground flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium outline-none focus-visible:underline [&::-webkit-details-marker]:hidden">
              <ChevronRight className="size-3.5 transition-transform duration-150 group-open:rotate-90" aria-hidden="true" />
              {t.how.title}
            </summary>
            <div className="text-muted-foreground mt-2 flex max-w-2xl flex-col gap-2 pl-5 text-[0.8125rem] leading-relaxed text-pretty">
              <p>{t.how.body}</p>
              <p>{summary.calibration.points > 0 ? fill(t.how.fit, { points: summary.calibration.points, error: secs(summary.calibration.rmsS) }) : t.how.fallback}</p>
            </div>
          </details>
        </>
      }
      rail={
        <>
        <Section label={t.starterTitle}>
          <div className="flex flex-col gap-3 px-2 py-2">
            {starterSwap ? (
              <>
                <div className="flex items-center gap-2.5">
                  <Who name={starterSwap.best.name} />
                  <span className="row-title min-w-0 flex-1 text-pretty">{fill(t.levers.starter.title, { name: starterSwap.best.name })}</span>
                </div>
                <p className="text-muted-foreground text-[0.8125rem] leading-relaxed text-pretty">
                  {fill(t.levers.starter.body, {
                    name: starterSwap.best.name,
                    their: secs(starterSwap.theirs),
                    current: secs(starterSwap.now),
                    currentName: starterSwap.current.name,
                  })}
                </p>
                <div className="flex items-center gap-3">
                  <span className="metric">{fill(t.saving, { time: secs(starterSwap.now - starterSwap.theirs) })}</span>
                  <span className="text-muted-foreground text-xs">{t.perStart}</span>
                  <span className="ml-auto">
                    <PlanIt title={fill(t.levers.starter.task, { name: starterSwap.best.name })} role={ROLES.starter} />
                  </span>
                </div>
              </>
            ) : bestStarter ? (
              <div className="flex items-center gap-2.5">
                <Who name={bestStarter.name} />
                <span className="flex min-w-0 flex-col">
                  <span className="row-title truncate">{bestStarter.name}</span>
                  <span className="row-meta truncate">
                    {t.starters.recommended} · {secs(bestStarter.trainerS)} s
                  </span>
                </span>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">{t.starters.none}</p>
            )}
            <button type="button" onClick={() => replaceQuery({ tab: "starts" })} className="text-foreground hover:text-muted-foreground flex items-center gap-1.5 self-start text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:underline">
              {t.startsLink}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </Section>
        {checks.length > 0 ? (
          <Section label={messages.tips.forRace}>
            <TipList tips={checks} className="px-2 py-2" />
          </Section>
        ) : null}
        </>
      }
    />
  );
}
