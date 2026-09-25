"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Mic, Pencil, Plus, Timer } from "lucide-react";
import { toast } from "sonner";
import { LineChart } from "@/components/charts/line-chart";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/workspace/callout";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Row, Screen, Section } from "@/components/workspace/row";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { clock, parseClock, rehearsalReport, TALK_AREAS, TALK_SPARE_S, talkPlan } from "@/lib/pitch/model";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Id, TalkArea, TalkPart } from "@/lib/season/types";
import { whenText } from "@/lib/season/when";
import { cn } from "@/lib/utils";

const p = messages.screens.pitch;
const t = p.talk;
const tm = p.timer;
const r = p.result;
const h = p.history;

/**
 * The judged talk: an outline that covers every area the judges score, each part with a speaker
 * and a time, a timer that runs through it part by part, and every run-through kept with who
 * watched and what they said. The talk is worth more than any portfolio, and it is the one thing
 * a team can only get better at by doing it out loud.
 */
export function TalkView() {
  const season = useSeason((state) => state.season);
  const parts = season.talk;
  const limitS = season.pitch.talkLimitS;
  const plan = useMemo(() => talkPlan(parts, limitS, season.members), [parts, limitS, season.members]);
  const last = season.rehearsals[0];
  const lastSpare = last ? limitS - last.totalS : null;
  const name = (id: Id | null) => (id ? (memberById(season, id)?.name ?? "") : "");

  return (
    <Screen>
      <StatStrip>
        <Stat label={t.planned} value={clock(plan.plannedS)} unit={`/ ${clock(limitS)}`} tone={plan.spareS < 0 ? "danger" : plan.spareS < TALK_SPARE_S ? "default" : "ok"}>
          <span className={cn("text-xs", plan.spareS < 0 ? "text-danger" : "text-muted-foreground")}>{plan.spareS < 0 ? fill(t.over, { time: clock(-plan.spareS) }) : fill(t.spare, { time: clock(plan.spareS) })}</span>
        </Stat>
        <Stat label={t.last} value={last ? clock(last.totalS) : "–"} tone={lastSpare !== null && lastSpare < 0 ? "danger" : last ? "ok" : "default"}>
          <span className="text-muted-foreground text-xs">{last ? `${whenText(last.at)} · ${lastSpare! < 0 ? fill(h.overBy, { time: clock(-lastSpare!) }) : h.under}` : t.lastNone}</span>
        </Stat>
        <Stat label={h.title} value={String(season.rehearsals.length)} />
      </StatStrip>

      <Rehearse parts={parts} limitS={limitS} />

      <Section
        label={t.outline}
        count={parts.length}
        action={
          <span className="flex items-center gap-1">
            <LimitDialog limitS={limitS} />
            <PartDialog />
          </span>
        }
      >
        <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{t.outlineNote}</p>
        {parts.length === 0 ? <EmptyOutline /> : null}
        {parts.map((part, index) => (
          <Row
            key={part.id}
            wrap
            leading={<span className="num text-muted-foreground text-xs">{index + 1}</span>}
            title={part.title}
            meta={[p.areas[part.area], part.speakerId ? name(part.speakerId) : t.noSpeaker, part.notes].filter(Boolean).join(" · ")}
            trailing={
              <>
                <span className="num text-[0.8125rem] font-medium">{clock(part.seconds)}</span>
                <MoveButtons part={part} first={index === 0} last={index === parts.length - 1} />
                <PartDialog part={part} />
              </>
            }
          />
        ))}
        {plan.missing.length > 0 || plan.unspoken.length > 0 || plan.silent.length > 0 ? (
          <ul className="flex flex-col gap-1 px-2 pt-1 pb-2 text-xs">
            {plan.missing.length > 0 ? <li className="text-warn text-pretty">{fill(t.missing, { areas: plan.missing.map((area) => p.areas[area].toLowerCase()).join(", ") })}</li> : null}
            {plan.unspoken.length > 0 ? <li className="text-warn">{plan.unspoken.length === 1 ? t.unspokenOne : fill(t.unspoken, { count: plan.unspoken.length })}</li> : null}
            {plan.silent.length > 0 ? <li className="text-muted-foreground text-pretty">{fill(t.silent, { names: plan.silent.map((member) => member.name).join(", ") })}</li> : null}
          </ul>
        ) : null}
        {plan.speakers.length > 0 ? (
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 px-2 pb-2 text-xs">
            <span className="col-head">{t.speakers}</span>
            {plan.speakers.map((entry) => (
              <span key={entry.memberId} className="flex items-center gap-1.5">
                <Who name={name(entry.memberId)} />
                <span className="num">{clock(entry.seconds)}</span>
              </span>
            ))}
          </div>
        ) : null}
      </Section>

      <History limitS={limitS} />
    </Screen>
  );
}

function EmptyOutline() {
  const addTalkTemplate = useSeason((state) => state.addTalkTemplate);
  return (
    <div className="flex flex-col items-start gap-2 px-2 py-3">
      <p className="text-muted-foreground text-sm text-pretty">{t.empty}</p>
      <Button size="sm" variant="outline" onClick={() => toast.success(fill(t.templateAdded, { count: addTalkTemplate() }))}>
        {t.template}
      </Button>
    </div>
  );
}

function MoveButtons({ part, first, last }: { part: TalkPart; first: boolean; last: boolean }) {
  const moveTalkPart = useSeason((state) => state.moveTalkPart);
  return (
    <span className="flex">
      <Button size="icon" variant="ghost" className="size-7" disabled={first} aria-label={fill(t.up, { part: part.title })} onClick={() => moveTalkPart(part.id, -1)}>
        <ArrowUp className="size-3.5" />
      </Button>
      <Button size="icon" variant="ghost" className="size-7" disabled={last} aria-label={fill(t.down, { part: part.title })} onClick={() => moveTalkPart(part.id, 1)}>
        <ArrowDown className="size-3.5" />
      </Button>
    </span>
  );
}

/** Adds a part, or edits one: what it covers, what it answers for the judges, who gives it and for how long. */
function PartDialog({ part }: { part?: TalkPart }) {
  const season = useSeason((state) => state.season);
  const addTalkPart = useSeason((state) => state.addTalkPart);
  const updateTalkPart = useSeason((state) => state.updateTalkPart);
  const removeTalkPart = useSeason((state) => state.removeTalkPart);
  const d = t.partDialog;
  const people = season.members.filter((member) => member.role !== "teacher");
  return (
    <QuickDialog
      trigger={
        part ? (
          <Button size="icon" variant="ghost" className="size-7" aria-label={`${d.editTitle}: ${part.title}`}>
            <Pencil className="size-3.5" />
          </Button>
        ) : (
          <Button size="xs" variant="ghost">
            <Plus />
            {t.add}
          </Button>
        )
      }
      title={part ? d.editTitle : d.title}
      fields={[
        { key: "title", label: d.name, placeholder: d.namePlaceholder, required: true, initial: part?.title },
        { key: "area", label: d.area, type: "select", options: TALK_AREAS.map((area) => ({ value: area, label: p.areas[area] })), initial: part?.area },
        { key: "speaker", label: d.speaker, type: "select", options: [{ value: "", label: t.noSpeaker }, ...people.map((member) => ({ value: member.id, label: member.name }))], initial: part?.speakerId ?? "" },
        { key: "seconds", label: d.seconds, placeholder: "1:30", required: true, initial: part ? clock(part.seconds) : "" },
        { key: "notes", label: d.notes, placeholder: d.notesPlaceholder, initial: part?.notes },
      ]}
      submit={part ? d.save : d.submit}
      onSubmit={(values) => {
        const seconds = parseClock(values.seconds ?? "");
        if (seconds === null || seconds < 5 || seconds > 1800) return d.invalid;
        const input = { title: values.title!.trim(), area: values.area as TalkArea, speakerId: values.speaker || null, seconds, notes: values.notes?.trim() ?? "" };
        if (part) updateTalkPart(part.id, input);
        else addTalkPart(input);
      }}
      success={(values) => fill(part ? d.saved : d.added, { part: values.title!.trim() })}
      secondary={part ? { label: d.remove, onClick: () => removeTalkPart(part.id), success: fill(d.removed, { part: part.title }) } : undefined}
    />
  );
}

function LimitDialog({ limitS }: { limitS: number }) {
  const setPitch = useSeason((state) => state.setPitch);
  const d = t.limitDialog;
  return (
    <QuickDialog
      trigger={
        <Button size="xs" variant="ghost" className="text-muted-foreground">
          <Timer />
          {`${t.limit} ${clock(limitS)}`}
        </Button>
      }
      title={d.title}
      description={d.description}
      fields={[{ key: "limit", label: d.field, initial: clock(limitS), required: true }]}
      submit={d.submit}
      onSubmit={(values) => {
        const seconds = parseClock(values.limit ?? "");
        if (seconds === null || seconds < 60 || seconds > 3600) return d.invalid;
        setPitch({ talkLimitS: seconds });
      }}
      success={(values) => fill(d.saved, { time: clock(parseClock(values.limit ?? "") ?? limitS) })}
    />
  );
}

interface Running {
  startedAt: number;
  partStartedAt: number;
  index: number;
  order: TalkPart[];
  splits: Record<Id, number>;
}

/**
 * The run-through timer. It follows the outline: Next part at each hand-over, Finish at the last
 * word, and the result says how the whole and each part went against the plan and the limit.
 */
function Rehearse({ parts, limitS }: { parts: TalkPart[]; limitS: number }) {
  const season = useSeason((state) => state.season);
  const saveRehearsal = useSeason((state) => state.saveRehearsal);
  const [running, setRunning] = useState<Running | null>(null);
  const [result, setResult] = useState<{ parts: Record<Id, number>; totalS: number } | null>(null);
  const [audience, setAudience] = useState("");
  const [feedback, setFeedback] = useState("");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [running]);

  function start() {
    const at = Date.now();
    setResult(null);
    setNow(at);
    setRunning({ startedAt: at, partStartedAt: at, index: 0, order: parts, splits: {} });
  }

  function next() {
    if (!running) return;
    const at = Date.now();
    const part = running.order[running.index]!;
    const splits = { ...running.splits, [part.id]: Math.round((at - running.partStartedAt) / 1000) };
    if (running.index + 1 < running.order.length) {
      setRunning({ ...running, index: running.index + 1, partStartedAt: at, splits });
      return;
    }
    setRunning(null);
    setResult({ parts: splits, totalS: Math.round((at - running.startedAt) / 1000) });
  }

  function save() {
    if (!result) return;
    saveRehearsal({ ...result, audience: audience.trim(), feedback: feedback.trim() });
    toast.success(fill(r.saved, { time: clock(result.totalS) }));
    setResult(null);
    setAudience("");
    setFeedback("");
  }

  if (running) {
    const part = running.order[running.index]!;
    const elapsed = (now - running.startedAt) / 1000;
    const inPart = (now - running.partStartedAt) / 1000;
    const nextPart = running.order[running.index + 1];
    const speaker = part.speakerId ? (memberById(season, part.speakerId)?.name ?? "") : "";
    return (
      <Section label={tm.title}>
        <div className="bg-accent/40 flex flex-col gap-4 rounded-xl px-4 py-4" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="col-head">{tm.elapsed}</span>
              <span className={cn("num text-4xl font-semibold tracking-tight", elapsed > limitS && "text-danger")}>{clock(elapsed)}</span>
              <span className={cn("text-xs", elapsed > limitS ? "text-danger" : "text-muted-foreground")}>{elapsed > limitS ? fill(tm.overLimit, { time: clock(elapsed - limitS) }) : fill(tm.left, { time: clock(limitS - elapsed) })}</span>
            </div>
            <div className="flex flex-col items-end gap-1 text-right">
              <span className="col-head">{tm.thisPart}</span>
              <span className={cn("num text-2xl font-semibold", inPart > part.seconds && "text-warn")}>{clock(inPart)}</span>
              <span className={cn("text-xs", inPart > part.seconds ? "text-warn" : "text-muted-foreground")}>{inPart > part.seconds ? fill(tm.partOver, { time: clock(inPart - part.seconds) }) : fill(tm.plannedFor, { time: clock(part.seconds) })}</span>
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">
              {running.index + 1}. {part.title}
            </span>
            <span className="text-muted-foreground text-xs">{[speaker, nextPart ? fill(tm.upNext, { part: nextPart.title }) : tm.lastPart].filter(Boolean).join(" · ")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={next}>{nextPart ? tm.next : tm.finish}</Button>
            {nextPart ? (
              <Button variant="outline" onClick={() => {
                // Finishing early keeps what was timed: the parts given, and the whole so far.
                const at = Date.now();
                const splits = { ...running.splits, [part.id]: Math.round((at - running.partStartedAt) / 1000) };
                setRunning(null);
                setResult({ parts: splits, totalS: Math.round((at - running.startedAt) / 1000) });
              }}>
                {tm.finish}
              </Button>
            ) : null}
            <Button variant="ghost" onClick={() => setRunning(null)}>
              {tm.discard}
            </Button>
          </div>
        </div>
      </Section>
    );
  }

  if (result) {
    const report = rehearsalReport(result, parts, limitS);
    return (
      <Section label={fill(r.title, { time: clock(result.totalS) })}>
        <div className="flex flex-col gap-3 px-2 pt-1 pb-2">
          <p className={cn("text-sm", report.spareS < 0 ? "text-danger" : "text-ok")}>{report.spareS < 0 ? fill(r.over, { over: clock(-report.spareS), limit: clock(limitS) }) : fill(r.fits, { limit: clock(limitS), spare: clock(report.spareS) })}</p>
          {report.long.length > 0 ? <p className="text-warn text-xs text-pretty">{fill(r.longParts, { list: report.long.map((entry) => `${entry.part.title} (+${clock(entry.overS)})`).join(", ") })}</p> : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs">
              <span className="col-head">{r.audience}</span>
              <input value={audience} onChange={(event) => setAudience(event.target.value)} placeholder={r.audiencePlaceholder} className="border-border/60 focus-visible:border-brand h-9 rounded-lg border bg-transparent px-2.5 text-sm outline-none" />
            </label>
            <label className="flex flex-col gap-1 text-xs sm:col-span-2">
              <span className="col-head">{r.feedback}</span>
              <textarea value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder={r.feedbackPlaceholder} rows={3} className="border-border/60 focus-visible:border-brand rounded-lg border bg-transparent px-2.5 py-2 text-sm outline-none" />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={save}>
              {r.save}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setResult(null)}>
              {tm.discard}
            </Button>
          </div>
        </div>
      </Section>
    );
  }

  return (
    <Callout icon={<Mic className="size-4" />} action={<Button size="sm" onClick={start} disabled={parts.length === 0}>{tm.rehearse}</Button>}>
      <span className="text-pretty">{parts.length === 0 ? tm.noParts : tm.ready}</span>
    </Callout>
  );
}

/** Every run-through: its time against the limit, who watched, and what they said. */
function History({ limitS }: { limitS: number }) {
  const season = useSeason((state) => state.season);
  const rehearsals = season.rehearsals;
  const points = [...rehearsals].reverse().map((rehearsal) => ({ label: whenText(rehearsal.at), value: rehearsal.totalS, note: rehearsal.audience }));
  return (
    <Section label={h.title} count={rehearsals.length}>
      <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{h.note}</p>
      {rehearsals.length === 0 ? <EmptyRow>{h.none}</EmptyRow> : null}
      {rehearsals.length >= 2 ? (
        <div className="px-1 pb-2">
          <LineChart title={h.chart} points={points} format={clock} height={150} best="none" target={{ value: limitS, label: fill(h.limitLine, { time: clock(limitS) }) }} />
        </div>
      ) : null}
      {rehearsals.map((rehearsal) => {
        const spare = limitS - rehearsal.totalS;
        return (
          <Row
            key={rehearsal.id}
            wrap
            title={rehearsal.audience ? fill(h.line, { time: clock(rehearsal.totalS), audience: rehearsal.audience }) : clock(rehearsal.totalS)}
            meta={[whenText(rehearsal.at), rehearsal.feedback].filter(Boolean).join(" · ")}
            trailing={<Pill tone={spare < 0 ? "danger" : "ok"}>{spare < 0 ? fill(h.overBy, { time: clock(-spare) }) : h.under}</Pill>}
          />
        );
      })}
    </Section>
  );
}
