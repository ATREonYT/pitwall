"use client";

import { useState } from "react";
import { Check, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { StageTrack } from "@/components/build/stage-track";
import { TipList } from "@/components/build/tip-list";
import { formatMinutes } from "@/components/build/time";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Comments } from "@/components/workspace/comments";
import { Connected } from "@/components/workspace/connected";
import { History, type HistoryItem } from "@/components/workspace/history";
import { Frame, Line } from "@/components/workspace/drawer-frame";
import { HereNow } from "@/components/workspace/presence";
import { Who } from "@/components/workspace/status";
import { nextStage, stagesFor } from "@/lib/build/model";
import { tipsForPart } from "@/lib/build/tips";
import { fill, messages } from "@/lib/messages";
import { parseSeconds } from "@/lib/race/format";
import { agoLabel } from "@/lib/season/labels";
import { useSeason } from "@/lib/season/store";
import type { BuildPart, Id, WaitKey } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";
import { isObserver } from "@/lib/season/roles";

const b = messages.build;
const w = messages.workspace;
const WAITS: WaitKey[] = ["machine", "print", "paint", "glue", "delivery", "teacher"];
const MINUTES = [15, 30, 45, 60, 90, 120];

const DAY_MS = 86_400_000;
const whenLabel = (daysAgo: number) => (daysAgo <= 0 ? messages.screens.race.runs.today : daysAgo === 1 ? messages.screens.race.runs.yesterday : fill(messages.screens.race.runs.daysAgo, { days: daysAgo }));

/**
 * One part of the car: where it is on its path and what "done" means for the step it is on, who
 * has it, the next step in their words, what it is waiting on, its mass, and everything anyone
 * has logged on it. Opened from the build, from Today, or from anything that mentions the part.
 */
export function PartDrawer({ id }: { id: Id }) {
  const season = useSeason((state) => state.season);
  const setPartStage = useSeason((state) => state.setPartStage);
  const updatePart = useSeason((state) => state.updatePart);
  const weighPart = useSeason((state) => state.weighPart);
  const startSession = useSeason((state) => state.startSession);
  const open = useUi((state) => state.open);
  const part = season.build.parts.find((entry) => entry.id === id);
  const [next, setNext] = useState(part?.next ?? "");
  const [mass, setMass] = useState(part?.massG === null || part?.massG === undefined ? "" : String(part.massG));
  if (!part) return null;
  const path = stagesFor(part.process);
  const nameOf = (memberId: Id) => season.members.find((member) => member.id === memberId)?.name ?? "";
  // The stints logged on it, for its history beside the changes made to it.
  const stints: HistoryItem[] = season.buildLog
    .filter((entry) => entry.partId === part.id)
    .map((entry) => ({
      id: entry.id,
      byId: entry.memberId,
      text: entry.text,
      meta: [nameOf(entry.memberId), formatMinutes(entry.minutes), entry.moved ? fill(b.moveOn, { stage: b.stages[entry.moved].name }) : null].filter(Boolean).join(" · "),
      at: Date.now() - entry.daysAgo * DAY_MS,
      when: whenLabel(entry.daysAgo),
    }));
  const people = season.members.filter((member) => !isObserver(member.role));
  const tips = tipsForPart(part);
  const kicker = `${b.processes[part.process]}${part.count > 1 ? ` · ${fill(b.count, { count: part.count })}` : ""}`;

  function saveMass() {
    const trimmed = mass.trim();
    if (!trimmed) return part && part.massG !== null ? updatePart(part.id, { massG: null }) : undefined;
    const value = parseSeconds(trimmed.replace(/\s*g$/i, ""));
    if (value === null || !Number.isFinite(value) || value <= 0 || value > 500) return void toast.error(b.part.badMass);
    // Every change is a weighing: kept with the ones before it, to a hundredth of a gram.
    const grams = Math.round(value * 100) / 100;
    if (grams !== part?.massG) weighPart(part!.id, grams);
  }

  const handover = part.handover && part.handover.byId !== season.me ? part.handover : null;
  const working = season.sessions.find((entry) => entry.memberId === season.me);

  return (
    <Frame open title={part.name} kicker={kicker} description={b.part.stage}>
      <div className="flex px-5 pt-3 empty:hidden">
        <HereNow place={`part:${part.id}`} />
      </div>
      <div className="px-5 pt-3 pb-1 empty:hidden">
        <Connected on={{ type: "part", id: part.id }} heading />
      </div>
      {handover ? (
        <div className="bg-accent/50 flex flex-col gap-1 border-b px-5 py-3">
          <span className="col-head">{b.session.handover.title}</span>
          <span className="text-[0.875rem] text-pretty">{fill(b.session.handover.line, { name: nameOf(handover.byId), when: agoLabel(handover.at), minutes: handover.minutes, did: handover.did })}</span>
          {part.next ? <span className="text-[0.875rem] font-medium text-pretty">{fill(b.session.handover.next, { next: part.next })}</span> : null}
        </div>
      ) : null}
      {part.done || working?.partId === part.id ? null : (
        <div className="flex items-center gap-2 border-b px-5 py-3">
          <Button size="sm" onClick={() => startSession({ partId: part.id, goal: part.next })}>
            <Play />
            {handover ? b.session.handover.pickUp : b.session.startHere}
          </Button>
          {part.next ? <span className="text-muted-foreground min-w-0 truncate text-xs">{fill(messages.build.session.by, { goal: part.next })}</span> : null}
        </div>
      )}
      {part.stuck ? (
        <div className="bg-warn-dim/70 flex items-start gap-3 border-b px-5 py-3">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-warn text-[0.75rem] font-medium">{b.part.stuck}</span>
            <span className="text-[0.875rem] text-pretty">{part.stuck}</span>
          </span>
          <Button size="xs" variant="outline" onClick={() => updatePart(part.id, { stuck: "" })}>
            {b.part.clearStuck}
          </Button>
        </div>
      ) : null}
      <div className="flex flex-col gap-2.5 border-b px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <span className="col-head">{b.part.stage}</span>
          <StageTrack part={part} />
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label={b.part.stage}>
          {path.map((stage) => (
            <button
              key={stage}
              type="button"
              onClick={() => setPartStage(part.id, stage)}
              aria-pressed={!part.done && part.stage === stage}
              title={b.stages[stage].done}
              className={cn("h-7 rounded-md border px-2.5 text-xs transition-colors", !part.done && part.stage === stage ? "border-foreground/60 bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:border-border")}
            >
              {b.stages[stage].name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPartStage(part.id, path[path.length - 1]!, !part.done)}
            aria-pressed={part.done}
            className={cn("flex h-7 items-center gap-1 rounded-md border px-2.5 text-xs transition-colors", part.done ? "border-ok/60 bg-ok-dim text-ok" : "text-muted-foreground hover:text-foreground hover:border-border")}
          >
            <Check className="size-3.5" aria-hidden="true" />
            {b.finished}
          </button>
        </div>
        {part.done ? null : <p className="text-muted-foreground text-xs text-pretty">{fill(b.part.doneWhen, { done: b.stages[part.stage].done })}</p>}
      </div>

      <Line label={b.part.owner}>
        <div className="flex flex-wrap gap-1">
          {people.map((member) => (
            <button key={member.id} type="button" onClick={() => updatePart(part.id, { ownerId: part.ownerId === member.id ? null : member.id })} aria-pressed={part.ownerId === member.id} className={cn("flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs transition-colors", part.ownerId === member.id ? "border-foreground/60 bg-accent" : "text-muted-foreground hover:text-foreground hover:border-border")}>
              <Who name={member.name} className="size-4 text-[0.5625rem]" />
              {member.name}
            </button>
          ))}
        </div>
      </Line>

      <Line label={b.part.next}>
        <input
          value={next}
          onChange={(event) => setNext(event.target.value)}
          onBlur={() => next.trim() !== part.next && updatePart(part.id, { next: next.trim() })}
          onKeyDown={(event) => event.key === "Enter" && (event.currentTarget as HTMLInputElement).blur()}
          placeholder={b.part.nextPlaceholder}
          aria-label={b.part.next}
          className="focus-visible:border-foreground/40 h-8 w-full rounded-md border bg-transparent px-2 text-[0.875rem] outline-none placeholder:text-muted-foreground/80"
        />
      </Line>

      <Line label={b.part.waiting}>
        <select
          value={part.waiting?.on ?? ""}
          onChange={(event) => updatePart(part.id, { waiting: event.target.value ? { on: event.target.value as WaitKey, days: 0 } : null })}
          aria-label={b.part.waiting}
          className="focus-visible:border-foreground/40 h-8 w-full rounded-md border bg-transparent px-2 text-[0.875rem] outline-none"
        >
          <option value="">{b.part.notWaiting}</option>
          {WAITS.map((key) => (
            <option key={key} value={key}>
              {b.waits[key]}
            </option>
          ))}
        </select>
      </Line>

      <Line label={b.part.mass}>
        <input
          value={mass}
          inputMode="decimal"
          onChange={(event) => setMass(event.target.value)}
          onBlur={saveMass}
          onKeyDown={(event) => event.key === "Enter" && (event.currentTarget as HTMLInputElement).blur()}
          placeholder={b.part.massPlaceholder}
          aria-label={b.part.mass}
          className="num focus-visible:border-foreground/40 h-8 w-24 rounded-md border bg-transparent px-2 text-[0.875rem] outline-none placeholder:text-muted-foreground/80"
        />
        {part.massG !== null ? <span className="text-muted-foreground text-xs">g</span> : null}
      </Line>
      {part.weighings && part.weighings.length > 0 ? (
        <ol className="text-muted-foreground flex flex-col gap-0.5 border-t px-5 py-2.5 text-xs">
          {part.weighings.slice(0, 4).map((weighing) => (
            <li key={weighing.at} className="num">
              {fill(messages.car.mass.history, { grams: weighing.grams.toFixed(2), stage: b.stages[weighing.stage].name })} · {nameOf(weighing.byId)}
            </li>
          ))}
        </ol>
      ) : null}

      {tips.length > 0 ? (
        <div className="flex flex-col gap-3 border-t px-5 py-4">
          <span className="col-head">{messages.tips.title}</span>
          <TipList tips={tips} />
        </div>
      ) : null}

      <div className="flex flex-col gap-3 border-t px-5 py-4">
        <span className="col-head">{messages.workspace.comments.title}</span>
        <Comments on={{ type: "part", id: part.id }} />
      </div>

      <div className="flex flex-col gap-3 border-t px-5 py-4">
        <span className="col-head">{b.part.history}</span>
        <History on={{ type: "part", id: part.id }} extra={stints} empty={b.part.noHistory} />
      </div>

      <div className="mt-auto flex items-center gap-2 border-t px-5 py-3">
        <Button size="sm" className="ml-auto" onClick={() => open({ kind: "log", partId: part.id })}>
          <Plus />
          {b.log.button}
        </Button>
      </div>
    </Frame>
  );
}

/**
 * Logging a stint of work, in about thirty seconds: which part, what was done in a line, how
 * long, whether it is ready for its next stage, and whether it belongs in the portfolio.
 */
export function LogDrawer({ partId, park = false }: { partId?: Id; park?: boolean }) {
  const season = useSeason((state) => state.season);
  const logWork = useSeason((state) => state.logWork);
  const close = useUi((state) => state.close);
  const open = useUi((state) => state.open);
  const mine = season.build.parts.filter((part) => !part.done && part.ownerId === season.me);
  const session = park ? season.sessions.find((entry) => entry.memberId === season.me) : undefined;
  const [selected, setSelected] = useState<string>(partId ?? session?.partId ?? mine[0]?.id ?? "");
  const [text, setText] = useState(session?.goal ?? "");
  // A parked session knows how long it ran; round it to the nearest of the usual lengths.
  const [minutes, setMinutes] = useState(() => (session ? MINUTES.reduce((best, value) => (Math.abs(value - (Date.now() - session.startedAt) / 60_000) < Math.abs(best - (Date.now() - session.startedAt) / 60_000) ? value : best), 30) : 30));
  const initial = season.build.parts.find((entry) => entry.id === (partId ?? session?.partId ?? mine[0]?.id));
  const [next, setNext] = useState(initial?.next ?? "");
  const [stuck, setStuck] = useState(initial?.stuck ?? "");
  const [moveOn, setMoveOn] = useState(false);
  const [evidence, setEvidence] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const part: BuildPart | undefined = season.build.parts.find((entry) => entry.id === selected);
  const onward = part ? nextStage(part) : null;
  const open_ = season.build.parts.filter((entry) => !entry.done);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim()) return setProblem(b.log.needText);
    logWork({ partId: part?.id ?? null, minutes, text: text.trim(), moveOn: Boolean(part) && moveOn, evidence, ...(part ? { next, stuck } : {}) });
    toast.success(part ? fill(b.log.saved, { minutes, part: part.name }) : fill(b.log.savedCar, { minutes }));
    // Back to the part if that is where this came from, so its history shows the new line.
    if (partId) open({ kind: "part", id: partId });
    else close();
  }

  return (
    <Frame open title={park ? b.log.parkTitle : b.log.title} description={park ? b.log.parkDescription : b.log.description}>
      <form onSubmit={submit} className="flex flex-1 flex-col">
        <p className="text-muted-foreground px-5 pt-4 text-xs text-pretty">{park ? b.log.parkDescription : b.log.description}</p>
        <div className="flex flex-col gap-4 px-5 py-4">
          <label className="flex flex-col gap-1.5 text-xs">
            <span className="col-head">{b.log.part}</span>
            <select
              value={selected}
              onChange={(event) => {
                const chosen = season.build.parts.find((entry) => entry.id === event.target.value);
                setSelected(event.target.value);
                setMoveOn(false);
                setNext(chosen?.next ?? "");
                setStuck(chosen?.stuck ?? "");
              }}
              className="focus-visible:border-foreground/40 h-9 rounded-md border bg-transparent px-2 text-sm outline-none">
              {open_.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name}
                </option>
              ))}
              <option value="">{b.log.car}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs">
            <span className="col-head">{b.log.what}</span>
            <input autoFocus value={text} onChange={(event) => { setText(event.target.value); setProblem(null); }} placeholder={b.log.whatPlaceholder} className="focus-visible:border-foreground/40 h-9 rounded-md border bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground/80" />
          </label>
          <fieldset className="flex flex-col gap-1.5 text-xs">
            <legend className="col-head mb-1.5">{b.log.time}</legend>
            <div className="flex flex-wrap gap-1">
              {MINUTES.map((value) => (
                <button key={value} type="button" onClick={() => setMinutes(value)} aria-pressed={minutes === value} className={cn("num h-8 rounded-md border px-2.5 text-xs transition-colors", minutes === value ? "border-foreground/60 bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:border-border")}>
                  {formatMinutes(value)}
                </button>
              ))}
            </div>
          </fieldset>
          {part ? (
            <>
              <label className="flex flex-col gap-1.5 text-xs">
                <span className="col-head">{b.log.next}</span>
                <input value={next} onChange={(event) => setNext(event.target.value)} placeholder={b.log.nextPlaceholder} className="focus-visible:border-foreground/40 h-9 rounded-md border bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground/80" />
              </label>
              <label className="flex flex-col gap-1.5 text-xs">
                <span className="col-head">{b.log.stuck}</span>
                <input value={stuck} onChange={(event) => setStuck(event.target.value)} placeholder={b.log.stuckPlaceholder} className="focus-visible:border-foreground/40 h-9 rounded-md border bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground/80" />
              </label>
            </>
          ) : null}
          {part ? (
            <label className="flex items-center gap-2.5 text-sm">
              <Checkbox checked={moveOn} onCheckedChange={(value) => setMoveOn(value === true)} />
              {onward ? fill(b.log.moveOn, { stage: b.stages[onward].name }) : b.log.finishes}
            </label>
          ) : null}
          <label className="flex items-center gap-2.5 text-sm">
            <Checkbox checked={evidence} onCheckedChange={(value) => setEvidence(value === true)} />
            {b.log.evidence}
          </label>
          {problem ? <p className="text-danger text-xs" role="alert">{problem}</p> : null}
        </div>
        <div className="mt-auto flex items-center gap-2 border-t px-5 py-3">
          <Button type="button" variant="ghost" size="sm" onClick={close}>
            {w.quick.cancel}
          </Button>
          <Button type="submit" size="sm" className="ml-auto">
            {b.log.submit}
          </Button>
        </div>
      </form>
    </Frame>
  );
}
