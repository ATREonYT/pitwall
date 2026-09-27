"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { MomentumChart } from "@/components/build/momentum-chart";
import { StageTrack } from "@/components/build/stage-track";
import { CarsSection, MassSection } from "@/components/build/mass-view";
import { formatMinutes } from "@/components/build/time";
import { WorkingNow } from "@/components/build/work-card";
import { ChartTip } from "@/components/charts/tip";
import { useWidth } from "@/components/charts/use-width";
import { Button } from "@/components/ui/button";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { Section, SplitScreen } from "@/components/workspace/row";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { Who } from "@/components/workspace/status";
import { BUILD_STAGES, carProgress, momentum, stalled, thisWeek, unowned, waiting } from "@/lib/build/model";
import { fill, messages } from "@/lib/messages";
import { todayDate } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { BuildPart, BuildProcess, BuildStage, PartKind } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";
import { isObserver } from "@/lib/season/roles";

const b = messages.build;
const PROCESSES: BuildProcess[] = ["cnc", "print", "laser", "hand", "bought"];
const KINDS = Object.keys(b.kinds) as PartKind[];
/** At most this many "needs a hand" lines: the few that matter, not a wall of warnings. */
const ATTENTION = 3;

/**
 * The pipeline: one column per stage, each part a square in the column of the stage it is at,
 * finished parts in a column of their own. Hover or focus a square for the part's name; open it
 * to work on it.
 */
function Pipeline({ parts }: { parts: BuildPart[] }) {
  const open = useUi((state) => state.open);
  const { ref, width } = useWidth<HTMLDivElement>(640);
  const [tip, setTip] = useState<{ part: BuildPart; x: number; y: number } | null>(null);
  const columns: { key: BuildStage | "done"; label: string; parts: BuildPart[] }[] = [
    ...BUILD_STAGES.map((stage) => ({ key: stage, label: b.stages[stage].name, parts: parts.filter((part) => !part.done && part.stage === stage) })),
    { key: "done" as const, label: b.finished, parts: parts.filter((part) => part.done) },
  ];
  return (
    <div ref={ref} className="relative" onPointerLeave={() => setTip(null)}>
      {/* Two rows of four on a phone, so every stage keeps its whole name; one row of eight from there up. */}
      <ol className="bg-border grid grid-cols-4 gap-px overflow-hidden rounded-xl border sm:grid-cols-8">
        {columns.map((column) => (
          <li key={column.key} className="bg-panel flex min-w-0 flex-col gap-2 px-1.5 py-2.5 sm:px-2.5">
            <span className="text-muted-foreground truncate text-[0.6875rem] font-medium sm:text-[0.75rem]">{column.label}</span>
            <span className="flex min-h-5 flex-wrap gap-1">
              {column.parts.map((part) => (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => open({ kind: "part", id: part.id })}
                  onPointerEnter={(event) => {
                    const box = event.currentTarget.getBoundingClientRect();
                    const host = event.currentTarget.closest("ol")!.getBoundingClientRect();
                    setTip({ part, x: box.left - host.left + box.width / 2, y: box.top - host.top });
                  }}
                  onFocus={(event) => {
                    const box = event.currentTarget.getBoundingClientRect();
                    const host = event.currentTarget.closest("ol")!.getBoundingClientRect();
                    setTip({ part, x: box.left - host.left + box.width / 2, y: box.top - host.top });
                  }}
                  onBlur={() => setTip(null)}
                  aria-label={`${part.name}, ${column.label}`}
                  className={cn("focus-visible:ring-ring/50 size-4 rounded-[4px] outline-none focus-visible:ring-2 sm:size-[1.125rem]", column.key === "done" ? "bg-ok" : part.waiting ? "bg-foreground/35" : "bg-foreground")}
                />
              ))}
            </span>
            <span className="num text-muted-foreground text-[0.75rem]">{column.parts.length}</span>
          </li>
        ))}
      </ol>
      {tip ? (
        <ChartTip
          x={tip.x}
          y={tip.y}
          width={width}
          title={tip.part.name}
          rows={[
            { label: b.part.stage, value: tip.part.done ? b.finished : b.stages[tip.part.stage].name },
            ...(tip.part.waiting ? [{ label: b.part.waiting, value: b.waits[tip.part.waiting.on] }] : []),
          ]}
        />
      ) : null}
    </div>
  );
}

/**
 * Car → Build: the race car part by part. How far along it is, where every part sits, the few
 * things that need a hand (a part waiting on a machine, one nobody has, one that stopped moving),
 * every part with its next step, and the team's work on it over the last fortnight.
 */
export function BuildView() {
  const season = useSeason((state) => state.season);
  const addPart = useSeason((state) => state.addPart);
  const updatePart = useSeason((state) => state.updatePart);
  const open = useUi((state) => state.open);
  const parts = season.build.parts;
  const progress = carProgress(parts);
  const days = useMemo(() => momentum(season.buildLog, 14), [season.buildLog]);
  const week = thisWeek(season.buildLog);
  const version = season.versions.find((entry) => entry.id === season.build.versionId);
  const people = season.members.filter((member) => !isObserver(member.role));
  const nameOf = (id: string | null) => season.members.find((member) => member.id === id)?.name ?? "";
  const order = (part: BuildPart) => (part.done ? 99 : BUILD_STAGES.indexOf(part.stage));
  const sorted = [...parts].sort((x, y) => order(x) - order(y));
  const waitText = (part: BuildPart) => {
    const days = part.waiting!.days;
    const on = b.waits[part.waiting!.on];
    return days <= 0 ? fill(b.attention.waitingToday, { part: part.name, on }) : days === 1 ? fill(b.attention.waitingOne, { part: part.name, on }) : fill(b.attention.waiting, { part: part.name, on, days });
  };
  const attention = [
    ...parts.filter((part) => !part.done && part.stuck).map((part) => ({ part, text: fill(b.attention.stuck, { name: nameOf(part.ownerId) || b.nobody, part: part.name, stuck: part.stuck }), take: false })),
    ...unowned(parts).map((part) => ({ part, text: fill(b.attention.unowned, { part: part.name }), take: true })),
    ...waiting(parts).filter((part) => (part.waiting?.days ?? 0) >= 2).map((part) => ({ part, text: waitText(part), take: false })),
    ...stalled(parts).filter((part) => part.ownerId !== null).map((part) => ({ part, text: fill(b.attention.stalled, { part: part.name, days: part.idleDays }), take: false })),
  ].slice(0, ATTENTION);
  const recent = season.buildLog.slice(0, 5);

  return (
    <SplitScreen
      main={
        <>
          <StatStrip>
            <Stat label={b.built} value={`${Math.round(progress.share * 100)}`} unit="%" />
            <Stat label={b.partsDone} value={fill(b.partsDoneValue, { done: progress.done, total: progress.total })} />
            <Stat label={b.thisWeek} value={formatMinutes(week.minutes)} />
          </StatStrip>

          <Section info={{ id: "build-pipeline", body: b.pipelineNote }} label={fill(b.heading, { version: version?.name ?? "" })}>
            <div data-tour="build" className="flex flex-col gap-2 px-1 pt-1 pb-1">
              <Pipeline parts={parts} />
            </div>
          </Section>

          <Section label={b.attention.title} count={attention.length || undefined}>
            {attention.length === 0 ? <p className="text-muted-foreground px-3 py-3 text-sm">{b.attention.clear}</p> : null}
            <ul className="flex flex-col">
              {attention.map(({ part, text, take }) => (
                <li key={`${part.id}-${text}`} className="flex items-center gap-3 rounded-lg px-3 py-2">
                  <span className={cn("size-1.5 shrink-0 rounded-full", take || part.stuck ? "bg-warn" : "bg-muted-foreground/60")} aria-hidden="true" />
                  <span className="min-w-0 flex-1 text-sm text-pretty">{text}</span>
                  {take ? (
                    <Button size="xs" variant="outline" onClick={() => updatePart(part.id, { ownerId: season.me })}>
                      {b.attention.take}
                    </Button>
                  ) : (
                    <Button size="xs" variant="ghost" onClick={() => open({ kind: "part", id: part.id })}>
                      {part.stuck ? b.attention.help : b.attention.open}
                      <ArrowRight />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Section>

          <Section
            label={b.parts}
            count={parts.length}
            action={
              <QuickDialog
                trigger={
                  <Button size="xs" variant="ghost">
                    <Plus />
                    {b.addPart}
                  </Button>
                }
                title={b.addDialog.title}
                description={b.addDialog.description}
                fields={[
                  { key: "name", label: b.addDialog.name, placeholder: b.addDialog.namePlaceholder, required: true },
                  { key: "kind", label: b.addDialog.kind, type: "select", options: KINDS.map((kind) => ({ value: kind, label: b.kinds[kind] })), initial: "other" },
                  { key: "process", label: b.addDialog.process, type: "select", options: PROCESSES.map((process) => ({ value: process, label: b.processes[process] })), initial: "print" },
                  { key: "count", label: b.addDialog.count, type: "number", initial: "1" },
                  { key: "owner", label: b.addDialog.owner, type: "select", options: [{ value: "", label: b.addDialog.nobody }, ...people.map((member) => ({ value: member.id, label: member.name }))] },
                ]}
                submit={b.addDialog.submit}
                onSubmit={(values) => {
                  addPart({ name: values.name!.trim(), kind: values.kind as PartKind, process: values.process as BuildProcess, count: Math.min(12, Math.max(1, Math.round(Number(values.count) || 1))), ownerId: values.owner || null });
                }}
                success={(values) => fill(b.addDialog.added, { name: values.name!.trim() })}
              />
            }
          >
            <ul className="flex flex-col">
              {sorted.map((part) => (
                <li key={part.id}>
                  <button type="button" onClick={() => open({ kind: "part", id: part.id })} className="row-item group hover:bg-accent/60 grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 rounded-lg px-3 py-2.5 text-left md:grid-cols-[minmax(0,13rem)_7.5rem_minmax(0,1fr)_auto]">
                    <span className="flex min-w-0 flex-col">
                      <span className="row-title truncate">
                        {part.name}
                        {part.count > 1 ? <span className="text-muted-foreground font-normal"> {fill(b.count, { count: part.count })}</span> : null}
                      </span>
                      <span className="row-meta truncate">
                        {part.done ? b.finished : b.stages[part.stage].name} · {b.processes[part.process]}
                      </span>
                    </span>
                    <StageTrack part={part} className="order-3 col-span-2 md:order-none md:col-span-1" />
                    <span className="order-4 col-span-2 min-w-0 text-[0.875rem] md:order-none md:col-span-1">
                      {part.waiting ? <span className="text-warn">{fill(b.waitingOn, { on: b.waits[part.waiting.on] })}</span> : <span className={cn("block truncate", part.next ? "text-foreground/80" : "text-muted-foreground")}>{part.done ? b.finished : part.next || b.noNext}</span>}
                    </span>
                    <span className="flex items-center gap-2">
                      {part.ownerId ? <Who name={nameOf(part.ownerId)} /> : <span className="text-muted-foreground text-xs">{b.nobody}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Section>

          <MassSection />
        </>
      }
      rail={
        <>
          <Section label={b.session.now} count={season.sessions.length || undefined}>
            <WorkingNow />
          </Section>
          <Section label={b.momentum.title}>
            <div className="flex flex-col gap-3 px-2 py-2">
              <p className="text-muted-foreground text-xs">{week.minutes === 0 ? b.momentum.none : fill(week.people === 1 ? b.momentum.weekOne : b.momentum.week, { time: formatMinutes(week.minutes), people: week.people })}</p>
              <MomentumChart days={days} today={todayDate(season)} />
            </div>
          </Section>
          <Section label={b.momentum.recent}>
            <ol className="flex flex-col gap-3 px-2 py-2">
              {recent.map((entry) => {
                const part = parts.find((each) => each.id === entry.partId);
                return (
                  <li key={entry.id} className="flex items-start gap-2.5">
                    <Who name={nameOf(entry.memberId)} className="mt-0.5" />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-[0.875rem] text-pretty">{entry.text}</span>
                      <span className="text-muted-foreground text-[0.75rem]">
                        {nameOf(entry.memberId)} · {part ? part.name : b.log.car} · {formatMinutes(entry.minutes)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </Section>
          <CarsSection />
        </>
      }
    />
  );
}
