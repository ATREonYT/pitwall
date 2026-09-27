"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Box, Check, Upload, UserPlus } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { InviteCodeCard } from "@/components/onboarding/invite-code-card";
import { SeasonLine } from "@/components/today/season-card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/workspace/page-header";
import { Who } from "@/components/workspace/status";
import { MODEL_ACCEPT, readDropped } from "@/lib/car/intake";
import { SAMPLE_CAR, useModels } from "@/lib/car/models";
import { fill, messages } from "@/lib/messages";
import { isUnplanned, todayDate } from "@/lib/season/derive";
import { dayLabel } from "@/lib/season/labels";
import { MIN_LEAD_DAYS, nextUp } from "@/lib/season/plan";
import { usePresence } from "@/lib/season/presence";
import { isObserver } from "@/lib/season/roles";
import { useSeason } from "@/lib/season/store";
import { pollNow } from "@/lib/season/sync";
import type { Id, Member, Season } from "@/lib/season/types";
import { cn } from "@/lib/utils";
import Link, { usePreviewMode, useRouter } from "@/lib/workspace-navigation";

const t = messages.screens.start;
const STEPS = ["event", "invite", "car", "plan", "first", "today"] as const;
type Step = (typeof STEPS)[number];
const CLASSES = ["Entry", "Development", "Professional"] as const;
const DAY = 86_400_000;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
/** How often the invite step asks whether anyone has joined. */
const JOIN_POLL_MS = 4_000;

const iso = (date: Date) => date.toISOString().slice(0, 10);
const daysFrom = (season: Season, value: string) => Math.round((new Date(`${value}T00:00:00Z`).getTime() - todayDate(season).getTime()) / DAY);
const dateText = (value: string) => dayLabel(new Date(`${value}T12:00:00`));
const namesOf = (people: Member[]) => new Intl.ListFormat("en-GB", { type: "conjunction" }).format(people.map((member) => member.name));

/** What the first run remembers between steps in this tab: the answers not yet in the plan, and the choices that are not facts about the team. */
interface Local {
  eventName: string;
  eventDate: string;
  className: string;
  confirmed: boolean;
  skippedInvite: boolean;
  firstTaskId: Id | null;
  startedAt: number;
}

function initialLocal(season: Season): Local {
  const today = todayDate(season);
  return {
    eventName: isUnplanned(season) ? "" : season.team.event.name,
    eventDate: iso(new Date(today.getTime() + season.team.event.daysOut * DAY)),
    className: (CLASSES as readonly string[]).includes(season.team.className) ? season.team.className : "Development",
    confirmed: false,
    skippedInvite: false,
    firstTaskId: null,
    startedAt: Date.now(),
  };
}

const storageKey = (teamId: string) => `pitwall.first-run.${teamId}`;

function useLocal(season: Season): [Local, (patch: Partial<Local>) => void] {
  const [local, setLocal] = useState<Local>(() => {
    try {
      const saved = window.sessionStorage.getItem(storageKey(season.team.id));
      if (saved) return { ...initialLocal(season), ...(JSON.parse(saved) as Partial<Local>) };
    } catch {
      // A private window keeps nothing between visits; the steps read the team's season anyway.
    }
    return initialLocal(season);
  });
  const update = (patch: Partial<Local>) =>
    setLocal((current) => {
      const next = { ...current, ...patch };
      try {
        window.sessionStorage.setItem(storageKey(season.team.id), JSON.stringify(next));
      } catch {
        // As above.
      }
      return next;
    });
  return [local, update];
}

/** The sample team's second person, who joins the sample's first run a moment after the code is shared. */
const SAMPLE_TEAMMATE: Member = { id: "u-noa", name: "Noa", email: "noa@example.com", role: "member", job: "Design engineer", joinedWeek: 1 };

/**
 * A new team's first five minutes, as six steps that each end in something real: the event and
 * the class, one teammate in, the car in the viewer, the season plan drawn back from the event,
 * the plan's first step done, and Today as the whole team now sees it. Where the team is comes
 * from its own season, so the steps pick up on any device; only the answers not yet in the plan
 * wait in this tab.
 */
export function StartScreen() {
  // Each team has its own first run: answers begun for one never carry into another.
  const teamId = useSeason((state) => state.season.team.id);
  return <FirstRun key={teamId} />;
}

function FirstRun() {
  const season = useSeason((state) => state.season);
  const setupSeason = useSeason((state) => state.setupSeason);
  const addVersion = useSeason((state) => state.addVersion);
  const setTaskStatus = useSeason((state) => state.setTaskStatus);
  const assignTask = useSeason((state) => state.assignTask);
  const setModel = useModels((state) => state.setModel);
  const pickSample = useModels((state) => state.pickSample);
  const hydrateModels = useModels((state) => state.hydrate);
  const samples = useModels((state) => state.samples);
  const models = useModels((state) => state.models);
  const preview = usePreviewMode();
  const router = useRouter();
  const reduced = useReducedMotion();
  const [local, update] = useLocal(season);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => hydrateModels(), [hydrateModels]);

  const planned = !isUnplanned(season);
  const teammates = season.members.filter((member) => member.id !== season.me && !isObserver(member.role));
  const version = season.versions.find((entry) => entry.id === season.build.versionId) ?? season.versions[0];
  const firstTask = local.firstTaskId ? season.tasks.find((task) => task.id === local.firstTaskId) : undefined;
  const done: Record<Step, boolean> = {
    event: planned || local.confirmed,
    invite: teammates.length > 0 || local.skippedInvite,
    car: Boolean(version),
    plan: planned,
    first: planned && (firstTask ? firstTask.status === "done" || firstTask.assigneeId !== season.me : season.tasks.some((task) => task.status === "done")),
    today: false,
  };
  const current: Step = STEPS.find((step) => !done[step]) ?? "today";
  const count = STEPS.filter((step) => done[step]).length;

  // Someone joining shows here as it happens: the invite step asks every few seconds.
  useEffect(() => {
    if (current !== "invite" || preview) return;
    const timer = window.setInterval(pollNow, JOIN_POLL_MS);
    return () => window.clearInterval(timer);
  }, [current, preview]);
  // The sample has nobody to join it, so its second person arrives on cue, and is seen here.
  useEffect(() => {
    if (current !== "invite" || !preview || teammates.length > 0) return;
    const timer = window.setTimeout(() => {
      useSeason.setState((state) => (state.season.members.some((member) => member.id === SAMPLE_TEAMMATE.id) ? state : { season: { ...state.season, members: [...state.season.members, { ...SAMPLE_TEAMMATE, joinedWeek: state.season.team.week }] } }));
      usePresence.getState().setOthers([{ memberId: SAMPLE_TEAMMATE.id, place: "start", at: Date.now() }]);
    }, 3_500);
    return () => window.clearTimeout(timer);
  }, [current, preview, teammates.length]);

  const daysOut = daysFrom(season, local.eventDate);
  const eventName = local.eventName.trim() || t.steps.event.namePlaceholder;

  const confirmEvent = () => {
    if (!(daysOut >= 7)) return setError(t.steps.event.tooSoon);
    setError(null);
    update({ confirmed: true });
  };

  // The team's first version holds its car, whichever way the car arrives.
  const ensureVersion = () => version ?? addVersion({ name: "v1-baseline", notes: "" });
  const takeFiles = (files: File[]) => {
    const intake = readDropped(files);
    if (intake.kind === "none") return;
    if (intake.kind === "error") return setError(intake.message);
    if (intake.kind === "picture") return setError(fill(messages.screens.car.viewer.unsupported, { ext: `.${intake.file.name.split(".").pop() ?? ""}` }));
    setError(null);
    const target = ensureVersion();
    setModel({ versionId: target.id, ...intake.model });
  };
  const takeSample = () => {
    setError(null);
    pickSample(ensureVersion().id);
  };

  const makePlan = () => {
    const deadlineDaysOut = Math.max(MIN_LEAD_DAYS, daysOut - 14);
    setupSeason({ stage: "starting", eventName, daysOut, deadlineDaysOut, className: local.className, hoursPerWeek: season.playbook.hoursPerWeek, stretch: false, done: [] });
    // The step to offer next is fixed now, so finishing it or handing it on is what ends the step.
    const fresh = useSeason.getState().season;
    const first = nextUp(fresh, fresh.me).focus ?? [...fresh.tasks].filter((task) => task.status !== "done").sort((a, b) => a.dueInDays - b.dueInDays)[0];
    update({ firstTaskId: first?.id ?? null });
  };

  const results: Record<Step, ReactNode> = {
    event: planned
      ? fill(t.steps.event.result, { event: season.team.event.name, date: dayLabel(new Date(todayDate(season).getTime() + season.team.event.daysOut * DAY)), class: season.team.className, weeks: Math.round(season.team.event.daysOut / 7) })
      : fill(t.steps.event.result, { event: eventName, date: dateText(local.eventDate), class: local.className, weeks: Math.round(daysOut / 7) }),
    invite: teammates.length > 0 ? fill(t.steps.invite.result, { names: namesOf(teammates) }) : t.steps.invite.resultNone,
    car: version ? (models[version.id] && !models[version.id]!.example ? fill(t.steps.car.result, { version: version.id, file: models[version.id]!.fileName }) : samples[version.id] ? fill(t.steps.car.resultSample, { version: version.id }) : fill(t.steps.car.resultVersion, { version: version.id, name: version.name })) : null,
    plan: planned ? fill(t.steps.plan.result, { count: season.tasks.length, weeks: season.team.totalWeeks }) : null,
    first: firstTask ? (firstTask.status === "done" ? fill(t.steps.first.result, { key: firstTask.key, title: firstTask.title }) : fill(t.steps.first.resultGiven, { key: firstTask.key, name: season.members.find((member) => member.id === firstTask.assigneeId)?.name ?? "" })) : t.steps.first.resultAny,
    today: null,
  };

  return (
    <div className="flex flex-col">
      <PageHeader title={t.title} subtitle={t.blurb} />
      <div className="gutter px-4 py-4 md:px-6 md:py-5">
        <div className="flex max-w-2xl flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1" aria-hidden="true">
              {STEPS.map((step) => (
                <span key={step} className={cn("h-1 flex-1 rounded-full transition-colors duration-200", done[step] ? "bg-foreground" : step === current ? "bg-cobalt" : "bg-hairline")} />
              ))}
            </div>
            <span className="num text-muted-foreground shrink-0 text-xs" aria-live="polite">
              {fill(t.progress, { done: count, total: STEPS.length })}
            </span>
          </div>

          <ol aria-label={t.stepsLabel} className="flex flex-col">
            {STEPS.map((step, index) => {
              const isCurrent = step === current;
              const copy = t.steps[step];
              return (
                <li key={step} aria-current={isCurrent ? "step" : undefined} className="relative flex gap-3.5 pb-5 last:pb-0">
                  {index < STEPS.length - 1 ? <span className={cn("absolute top-8 bottom-1 left-[13.5px] w-px", done[step] ? "bg-foreground/30" : "bg-hairline")} aria-hidden="true" /> : null}
                  <span className={cn("relative flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-200", done[step] ? "bg-foreground text-background" : isCurrent ? "ring-cobalt text-cobalt bg-background ring-2" : "bg-accent text-muted-foreground")}>
                    {done[step] ? (
                      <motion.span initial={reduced ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.2, ease: EASE_OUT }} className="flex">
                        <Check className="size-3.5" aria-hidden="true" />
                      </motion.span>
                    ) : (
                      index + 1
                    )}
                    <span className="sr-only">{done[step] ? t.doneLabel : isCurrent ? t.currentLabel : t.laterLabel}</span>
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
                    <div className="flex items-baseline gap-2">
                      <h2 className={cn("text-[0.9375rem] font-semibold", !done[step] && !isCurrent && "text-muted-foreground")}>{copy.title}</h2>
                      {step === "event" && done.event && !planned ? (
                        <button type="button" onClick={() => update({ confirmed: false })} className="text-muted-foreground hover:text-foreground ml-auto text-xs underline-offset-4 hover:underline">
                          {t.change}
                        </button>
                      ) : null}
                    </div>
                    {done[step] && results[step] ? <p className="text-muted-foreground text-sm">{results[step]}</p> : null}
                    <AnimatePresence initial={false}>
                      {isCurrent ? (
                        <motion.div
                          key={step}
                          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.2, ease: EASE_OUT }}
                          className="bg-panel border-border/60 mt-2 flex flex-col gap-4 rounded-2xl border p-4 md:p-5"
                        >
                          {step === "event" ? (
                            <EventStep local={local} update={update} onNext={confirmEvent} error={error} />
                          ) : step === "invite" ? (
                            <InviteStep season={season} teammates={teammates} preview={preview} onSkip={() => update({ skippedInvite: true })} />
                          ) : step === "car" ? (
                            <CarStep onFiles={takeFiles} onSample={takeSample} error={error} />
                          ) : step === "plan" ? (
                            <PlanStep eventName={eventName} hours={season.playbook.hoursPerWeek} onMake={makePlan} />
                          ) : step === "first" ? (
                            <FirstStep season={season} taskId={local.firstTaskId} teammates={teammates} onDone={(id) => setTaskStatus(id, "done")} onGive={(id, memberId) => assignTask(id, memberId)} onPick={(id) => update({ firstTaskId: id })} />
                          ) : (
                            <TodayStep season={season} teammates={teammates} startedAt={local.startedAt} onOpen={() => router.push("/app/today")} />
                          )}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </li>
              );
            })}
          </ol>

          {!planned ? (
            <p className="text-muted-foreground text-sm">
              {t.underway}{" "}
              <Link href="/app/plan?tab=playbook&setup=1" className="text-foreground underline-offset-4 hover:underline">
                {t.underwayLink}
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- steps

function EventStep({ local, update, onNext, error }: { local: Local; update: (patch: Partial<Local>) => void; onNext: () => void; error: string | null }) {
  const s = t.steps.event;
  const field = "focus-visible:border-ring border-input bg-background placeholder:text-muted-foreground/80 h-10 w-full rounded-lg border px-3 text-sm outline-none transition-colors";
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onNext();
      }}
    >
      <p className="text-muted-foreground text-sm leading-relaxed">{s.body}</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium">{s.name}</span>
          <input value={local.eventName} onChange={(event) => update({ eventName: event.target.value })} placeholder={s.namePlaceholder} maxLength={60} className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium">{s.date}</span>
          <input type="date" required value={local.eventDate} onChange={(event) => update({ eventDate: event.target.value })} className={cn(field, "num")} />
        </label>
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-xs font-medium">{s.class}</legend>
        <div className="flex flex-wrap gap-1.5">
          {CLASSES.map((value) => (
            <label key={value} className={cn("flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50", local.className === value ? "border-cobalt bg-cobalt/5 text-foreground font-medium" : "text-muted-foreground hover:text-foreground hover:border-border")}>
              <input type="radio" name="class" value={value} checked={local.className === value} onChange={() => update({ className: value })} className="sr-only" />
              {messages.onboarding.create.classes[value.toLowerCase() as "entry" | "development" | "professional"]}
            </label>
          ))}
        </div>
        <p className="text-muted-foreground text-xs leading-relaxed">{s.classHint}</p>
      </fieldset>
      {error ? (
        <p className="text-danger text-sm" role="alert">
          {error}
        </p>
      ) : null}
      <div>
        <Button type="submit">
          {t.next}
          <ArrowRight />
        </Button>
      </div>
    </form>
  );
}

function InviteStep({ season, teammates, preview, onSkip }: { season: Season; teammates: Member[]; preview: boolean; onSkip: () => void }) {
  const s = t.steps.invite;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm leading-relaxed">{s.body}</p>
      <InviteCodeCard code={season.team.inviteCode} teamName={season.team.name} />
      <div className="flex items-center gap-2 text-sm" role="status">
        {teammates.length > 0 ? (
          <>
            <Check className="text-ok size-4" aria-hidden="true" />
            <span className="font-medium">{fill(teammates.length === 1 ? s.joined : s.joinedMany, { name: teammates[0]!.name, names: namesOf(teammates) })}</span>
          </>
        ) : (
          <>
            <span className="bg-ok/70 session-live size-2 rounded-full" aria-hidden="true" />
            <span className="text-muted-foreground">{s.waiting}</span>
          </>
        )}
      </div>
      {preview && teammates.length === 0 ? <p className="text-muted-foreground text-xs">{s.sample}</p> : null}
      {teammates.length === 0 ? (
        <div>
          <Button variant="ghost" onClick={onSkip}>
            {s.skip}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function CarStep({ onFiles, onSample, error }: { onFiles: (files: File[]) => void; onSample: () => void; error: string | null }) {
  const s = t.steps.car;
  const tile = "hover:bg-accent/40 flex flex-col gap-2 rounded-xl border p-4 text-left transition-colors";
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm leading-relaxed">{s.body}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={cn(tile, "cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50")}>
          <Upload className="text-muted-foreground size-5" aria-hidden="true" />
          <span className="text-sm font-medium">{s.upload}</span>
          <span className="text-muted-foreground text-xs leading-relaxed">{s.uploadNote}</span>
          <input type="file" multiple accept={MODEL_ACCEPT} className="sr-only" onChange={(event) => onFiles([...(event.target.files ?? [])])} />
        </label>
        <button type="button" onClick={onSample} className={tile}>
          {/* The sample car's own still; the live one waits for the viewer. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/demo/car-${SAMPLE_CAR}.webp`} alt="" aria-hidden="true" className="-mt-1 h-16 w-auto self-start object-contain" />
          <span className="text-sm font-medium">{s.sample}</span>
          <span className="text-muted-foreground text-xs leading-relaxed">{s.sampleNote}</span>
        </button>
      </div>
      {error ? (
        <p className="text-danger text-sm" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function PlanStep({ eventName, hours, onMake }: { eventName: string; hours: number; onMake: () => void }) {
  const s = t.steps.plan;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm leading-relaxed">{fill(s.body, { event: eventName, hours })}</p>
      <div>
        <Button onClick={onMake}>
          {s.make}
          <ArrowRight />
        </Button>
      </div>
    </div>
  );
}

function FirstStep({ season, taskId, teammates, onDone, onGive, onPick }: { season: Season; taskId: Id | null; teammates: Member[]; onDone: (id: Id) => void; onGive: (id: Id, memberId: Id) => void; onPick: (id: Id) => void }) {
  const s = t.steps.first;
  const task = useMemo(() => (taskId ? season.tasks.find((entry) => entry.id === taskId) : undefined) ?? nextUp(season, season.me).focus ?? undefined, [season, taskId]);
  // A plan made elsewhere still has a first step to offer; it is fixed once shown.
  useEffect(() => {
    if (task && task.id !== taskId) onPick(task.id);
  }, [task, taskId, onPick]);
  const copy = task?.playId ? messages.playbook.plays[task.playId as keyof typeof messages.playbook.plays] : undefined;
  if (!task) return <p className="text-muted-foreground text-sm">{s.none}</p>;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground text-sm leading-relaxed">{s.body}</p>
      <article aria-labelledby="first-move-title" className="bg-background flex flex-col gap-2 rounded-xl border p-4">
        <span className="label-mono text-muted-foreground">{task.key}</span>
        <h3 id="first-move-title" className="text-base font-semibold text-pretty">
          {task.title}
        </h3>
        {copy && "why" in copy ? <p className="text-muted-foreground text-sm leading-relaxed">{String(copy.why)}</p> : null}
      </article>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => onDone(task.id)}>
          <Check />
          {s.done}
        </Button>
        {teammates.slice(0, 2).map((member) => (
          <Button key={member.id} variant="outline" onClick={() => onGive(task.id, member.id)}>
            <UserPlus />
            {fill(s.give, { name: member.name })}
          </Button>
        ))}
      </div>
    </div>
  );
}

function TodayStep({ season, teammates, startedAt, onOpen }: { season: Season; teammates: Member[]; startedAt: number; onOpen: () => void }) {
  const s = t.steps.today;
  const next = nextUp(season, season.me).focus;
  const minutes = Math.max(1, Math.round((Date.now() - startedAt) / 60_000));
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm leading-relaxed">{s.body}</p>
      <div className="bg-background flex flex-col gap-3 rounded-xl border p-4">
        <SeasonLine />
        {next ? (
          <div className="flex flex-col gap-0.5">
            <span className="col-head">{messages.screens.today.focus.title}</span>
            <span className="text-sm font-medium">
              <span className="label-mono text-muted-foreground mr-2">{next.key}</span>
              {next.title}
            </span>
          </div>
        ) : null}
        {season.activity[0] ? (
          <div className="flex flex-col gap-0.5">
            <span className="col-head">{s.latest}</span>
            <span className="text-sm">{season.activity[0].text}</span>
          </div>
        ) : null}
      </div>
      {teammates.length > 0 ? (
        <div className="flex items-center gap-2 text-sm">
          <span className="flex">
            {teammates.slice(0, 4).map((member, index) => (
              <Who key={member.id} name={member.name} className={cn("ring-background size-6 text-[0.625rem] ring-2", index > 0 && "-ml-1.5")} />
            ))}
          </span>
          <span>{fill(teammates.length === 1 ? s.together : s.togetherMany, { names: namesOf(teammates) })}</span>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={onOpen}>
          {s.open}
          <ArrowRight />
        </Button>
        <span className="text-muted-foreground text-xs">{fill(s.finished, { minutes })}</span>
      </div>
    </div>
  );
}

// Keeps the icon import honest for the car tile's fallback when the still is missing.
export const CAR_ICON = Box;
