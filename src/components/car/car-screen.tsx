"use client";

import { Box, Plus, X } from "lucide-react";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { useRouter } from "@/lib/workspace-navigation";
import Link from "@/lib/workspace-navigation";
import { useSearchParams } from "@/lib/workspace-navigation";
import { BuildView } from "@/components/build/build-view";
import { AeroView } from "@/components/car/aero-view";
import { SpecCheck } from "@/components/car/spec-check";
import { CarViewer } from "@/components/car/viewer/lazy";
import { LineChart } from "@/components/charts/line-chart";
import { Button } from "@/components/ui/button";
import { Row, Screen, Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { fill, messages } from "@/lib/messages";
import { addDays, memberById, shortDate, todayDate, weekStart } from "@/lib/season/derive";
import { useModels } from "@/lib/car/models";
import { useSeason } from "@/lib/season/store";
import { minMassG } from "@/lib/car/engineering";
import { teamRuleset } from "@/lib/spec/team";
import { replaceQuery } from "@/lib/season/url";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";
import { ProBadge, ProNote } from "@/components/billing/pro-note";
import { pairOpens, versionOpens } from "@/lib/billing/entitlements";
import { usePlan } from "@/lib/billing/store";
import type { Version } from "@/lib/season/types";

const t = messages.screens.car;
/** A version that has never run has no best time: 0 stands for none. */
const bestText = (bestS: number) => (bestS > 0 ? bestS.toFixed(3) : "–");
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16];
const MACHINE_COLOURS: Record<string, string> = { "CNC router": "var(--cat-3)", "3D printer": "var(--cat-4)", "Test track": "var(--cat-2)" };

/** Car (SPEC §4.4) on the season: Versions with their trends, the drawing, Spec check, Workshop. */
export function CarScreen() {
  const router = useRouter();
  const addVersion = useSeason((state) => state.addVersion);
  const season = useSeason((state) => state.season);
  const models = useModels((state) => state.models);
  const modelFor = useModels((state) => state.modelFor);
  const params = useSearchParams();
  const versions = season.versions;
  const massFloor = minMassG(teamRuleset(season));
  // A new team has no version yet: every tab that shows one says how to add the first instead.
  const latest = versions[0];
  const selectedId = params.get("version") ?? latest?.id;
  const selected = versions.find((version) => version.id === selectedId) ?? latest;
  const ordered = [...versions].reverse();
  const raced = versions.filter((version) => version.bestS > 0);
  const fastest = raced.reduce<Version | null>((best, version) => (!best || version.bestS < best.bestS ? version : best), null);
  const weekBookings = season.bookings.filter((booking) => booking.week === season.team.week);
  const laterBookings = season.bookings.filter((booking) => booking.week > season.team.week).sort((a, b) => a.week - b.week || a.day - b.day || a.startHour - b.startHour);
  const machines = [...new Set(season.bookings.map((booking) => booking.machine))];
  const tab = params.get("tab") ?? "build";
  const plan = usePlan((state) => state.plan);
  // On Free the newest versions open in 3D, and "what changed" is the newest against the one before.
  const opens = selected ? versionOpens(plan, versions, selected.id) : false;
  const before = selected ? versions[versions.indexOf(selected) + 1] : undefined;
  const against = selected ? (versions.find((version) => version.id === params.get("against") && version.id !== selected.id) ?? before) : undefined;
  const compareOpen = against && selected ? pairOpens(plan, versions, against.id, selected.id) : true;
  const openDrawer = useUi((state) => state.open);
  const removeBooking = useSeason((state) => state.removeBooking);
  const tabs = [
    { value: "build", label: t.tabs.build },
    { value: "versions", label: t.tabs.versions },
    { value: "aero", label: t.tabs.aero },
    { value: "viewer", label: t.tabs.viewer },
    { value: "spec", label: t.tabs.spec },
    { value: "workshop", label: t.tabs.workshop },
  ];
  return (
    <ViewTabs
      area="engineering"
      title={t.title}
      subtitle={t.blurb}
      tabs={tabs}
      defaultValue="build"
      actions={
        tab === "build" ? (
          <Button size="sm" onClick={() => openDrawer({ kind: "log" })}>
            <Plus />
            {messages.build.log.button}
          </Button>
        ) : (
        <>
          <Button variant="ghost" size="sm" onClick={() => router.push("/app/car?tab=viewer&mode=changes")}>
            {t.versions.compare}
          </Button>
          <QuickDialog
            trigger={
              <Button size="sm">{t.versions.new}</Button>
            }
            title={t.versions.newDialog.title}
            description={t.versions.newDialog.body}
            fields={[
              { key: "name", label: t.versions.newDialog.name, placeholder: t.versions.newDialog.namePlaceholder, required: true },
              { key: "notes", label: t.versions.newDialog.notes, placeholder: t.versions.newDialog.notesPlaceholder },
            ]}
            submit={t.versions.newDialog.submit}
            onSubmit={(values) => {
              addVersion({ name: values.name!.trim(), notes: values.notes?.trim() ?? "" });
            }}
            success={(values) => fill(t.versions.newDialog.added, { name: values.name!.trim() })}
          />
        </>
        )
      }
    >
      <ViewTab value="build">
        <BuildView />
      </ViewTab>
      <ViewTab value="versions">
       {!latest || !selected ? <NoVersion /> : (
       <Screen>
        <div data-tour="car" className="bg-panel border-border/50 grid gap-1 rounded-xl border p-1 md:grid-cols-3 [&>*]:min-w-0">
          <Trend title={t.versions.charts.best} unit=" s" points={ordered.filter((v) => v.bestS > 0).map((v) => ({ label: v.id, value: v.bestS, note: v.name }))} format={(v) => v.toFixed(3)} />
          <Trend title={t.versions.charts.mass} unit=" g" points={ordered.map((v) => ({ label: v.id, value: v.massG, note: v.name }))} format={(v) => v.toFixed(1)} target={massFloor !== null ? { value: massFloor, label: fill(t.versions.charts.floor, { value: massFloor.toFixed(0) }) } : undefined} color="var(--cat-2)" />
          <Trend title={t.versions.charts.drag} unit=" N" points={ordered.map((v) => ({ label: v.id, value: v.dragN, note: v.name }))} format={(v) => v.toFixed(3)} color="var(--cat-3)" target={season.race.dragN ? { value: season.race.dragN, label: fill(messages.car.targets.dragLine, { value: season.race.dragN.toFixed(3) }) } : undefined} />
        </div>
        <div className="grid gap-5 min-[1600px]:grid-cols-[minmax(0,2.3fr)_minmax(19rem,1fr)] xl:gap-6 [&>*]:min-w-0">
          <div className="flex flex-col gap-5">
        <Section label={t.tabs.versions} count={versions.length} action={<TargetsDialog />}>
        <div className="text-muted-foreground hidden grid-cols-[1fr_2rem_5rem_6rem_5rem_5rem_6rem] gap-3 px-3 py-2 md:grid">
          <span className="col-head">{t.versions.columns.name}</span>
          <span className="col-head">{t.versions.charts.by}</span>
          {(["date", "source", "mass", "drag", "best"] as const).map((column) => (
            <span key={column} className={cn("col-head", column !== "date" && column !== "source" && "text-right")}>
              {t.versions.columns[column]}
            </span>
          ))}
        </div>
        {versions.map((version) => (
          <Link key={version.id} href={`/app/car/v/${version.id}`} className="row-item hover:bg-accent/60 grid w-full grid-cols-[1fr_auto] items-center gap-3 px-3 py-2.5 text-left md:grid-cols-[1fr_2rem_5rem_6rem_5rem_5rem_6rem]">
            <span className="flex min-w-0 flex-col">
              <span className="row-title flex items-center gap-2">
                <span className="num text-brand-foreground">{version.id}</span>
                <span className="truncate">{version.name}</span>
              </span>
              <span className="text-muted-foreground truncate text-xs">
                {version.decision} · {version.why}
              </span>
            </span>
            <span className="hidden md:block">{version.byId ? <Who name={memberById(season, version.byId)?.name ?? "?"} /> : null}</span>
            <span className="num text-muted-foreground hidden text-xs md:block">{version.date}</span>
            <span className="hidden md:block"><Pill>{t.versions.sources[version.source]}</Pill></span>
            <span className="num hidden text-right text-[0.8125rem] md:block">{version.massG.toFixed(1)}</span>
            <span className="num hidden text-right text-[0.8125rem] md:block">{version.dragN.toFixed(3)}</span>
            <span className={cn("num text-right text-[0.8125rem] font-semibold", version.id === fastest?.id && "text-cat-4", !(version.bestS > 0) && "text-muted-foreground font-normal")}>{bestText(version.bestS)}</span>
          </Link>
        ))}
        </Section>
            <p className="label-mono text-muted-foreground/70 px-1">
              {t.versions.charts.lower} · <span className="text-cat-4">{t.versions.best}</span>
            </p>
          </div>

          <Section label={t.versions.latest}>
            <div className="flex flex-col gap-3.5 px-3 py-3">
              <div className="flex items-baseline gap-2">
                <span className="num text-brand-foreground metric-sm">{latest.id}</span>
                <span className="row-title truncate">{latest.name}</span>
                <Pill className="ml-auto">{t.versions.sources[latest.source]}</Pill>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <RailFigure label={t.versions.columns.mass} value={`${latest.massG.toFixed(1)} g`} />
                <RailFigure label={t.versions.columns.drag} value={latest.dragN.toFixed(3)} />
                <RailFigure label={t.versions.columns.best} value={latest.bestS > 0 ? `${latest.bestS.toFixed(3)} s` : "–"} />
              </div>
              <div className="flex flex-col gap-1">
                <span className="col-head">{t.detail.decision}</span>
                <span className="text-[0.8125rem]">{latest.decision}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="col-head">{t.detail.why}</span>
                <p className="text-muted-foreground text-xs leading-relaxed">{latest.why}</p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="col-head">{t.detail.changelog}</span>
                <p className="text-muted-foreground text-xs leading-relaxed">{latest.changelog}</p>
              </div>
              <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="num">{latest.parts} {t.detail.parts}</span>
                <span aria-hidden="true">·</span>
                <span className="num">{latest.bboxMm.length} × {latest.bboxMm.width} × {latest.bboxMm.height} mm</span>
                <span aria-hidden="true">·</span>
                <span className="num">{latest.date}</span>
              </div>
              <Button variant="outline" size="sm" className="self-start" asChild>
                <Link href={`/app/car/v/${latest.id}`}>{t.versions.open}</Link>
              </Button>
            </div>
          </Section>
        </div>
       </Screen>
       )}
      </ViewTab>

      <ViewTab value="aero">
        <AeroView />
      </ViewTab>

      <ViewTab value="viewer">
       {!selected ? <NoVersion /> : (
       <Screen>
        {opens ? (
          <>
            <ComparePicker versions={versions} selected={selected} against={against} />
            <CarViewer key={`${selected.id}-${compareOpen ? (against?.id ?? "") : "locked"}`} version={selected} previous={compareOpen ? against : undefined} compareLocked={!compareOpen} />
          </>
        ) : (
          <LockedVersion version={selected} />
        )}
        <Section label={t.viewer.progress.title} count={versions.length}>
          {versions.map((entry) => {
            const model = modelFor(entry.id);
            const parts = models[entry.id]?.parts.length ?? 0;
            return (
              <Row
                key={entry.id}
                id={entry.id}
                leading={<Box className={cn("size-4", model ? "text-brand-foreground" : "text-muted-foreground/50")} aria-hidden="true" />}
                title={entry.name}
                meta={`${entry.decision} · ${entry.date}`}
                trailing={
                  versionOpens(plan, versions, entry.id) ? (
                  <>
                    {parts > 0 ? <span className="num text-muted-foreground hidden text-xs sm:inline">{fill(t.viewer.progress.parts, { count: parts })}</span> : null}
                    <Pill tone={model ? "brand" : "muted"}>{model ? t.viewer.progress.hasModel : t.viewer.progress.noModel}</Pill>
                  </>
                  ) : (
                    <ProBadge />
                  )
                }
                onClick={() => replaceQuery({ tab: "viewer", version: entry.id })}
                active={entry.id === selected.id}
              />
            );
          })}
        </Section>
       </Screen>
       )}
      </ViewTab>

      <ViewTab value="spec">{selected ? <SpecCheck key={selected.id} version={selected} /> : <NoVersion />}</ViewTab>

      <ViewTab value="workshop">
       <Screen>
        <Section
          flush
          label={fill(t.workshop.week, { week: season.team.week })}
          action={
            <div className="flex items-center gap-3">
              <span className="text-muted-foreground hidden items-center gap-3 text-[0.6875rem] sm:flex">
                {machines.map((machine) => (
                  <span key={machine} className="flex items-center gap-1.5">
                    <span className="inline-block size-2 rounded-[2px]" style={{ background: MACHINE_COLOURS[machine] ?? "var(--muted-foreground)" }} aria-hidden="true" />
                    {machine}
                  </span>
                ))}
              </span>
              <BookSlot />
            </div>
          }
        >
          <div className="overflow-x-auto">
            <div className="grid min-w-[40rem] grid-cols-[3.25rem_repeat(5,minmax(0,1fr))]">
              <div />
              {t.workshop.days.map((day, index) => {
                const date = addDays(weekStart(season, season.team.week), index);
                const isToday = shortDate(date) === shortDate(todayDate(season));
                return (
                  <div key={day} className={cn("flex flex-col items-center gap-0.5 rounded-t-lg py-2", isToday && "bg-brand/10")}>
                    <span className={cn("text-[0.75rem] font-medium", isToday ? "text-brand-foreground" : "text-foreground")}>{day}</span>
                    <span className="num text-muted-foreground/70 text-[0.6875rem]">{shortDate(date)}</span>
                  </div>
                );
              })}
              <div className="pt-1">
                {HOURS.map((hour) => (
                  <div key={hour} className="num text-muted-foreground/70 relative h-11 pr-2 text-right text-[0.6875rem]">
                    <span className="absolute -top-1.5 right-2">{hour}:00</span>
                  </div>
                ))}
              </div>
              {t.workshop.days.map((day, dayIndex) => {
                const isToday = shortDate(addDays(weekStart(season, season.team.week), dayIndex)) === shortDate(todayDate(season));
                return (
                  <div key={day} className={cn("relative pt-1", isToday && "bg-brand/10 rounded-b-lg")} style={{ height: `${HOURS.length * 2.75 + 0.25}rem` }}>
                    {HOURS.map((hour) => (
                      <div key={hour} className="border-hairline/60 h-11 border-t first:border-t-0" />
                    ))}
                    {weekBookings
                      .filter((booking) => booking.day === dayIndex)
                      .map((booking) => {
                        const colour = MACHINE_COLOURS[booking.machine] ?? "var(--muted-foreground)";
                        return (
                          <div
                            key={booking.id}
                            className="absolute right-1.5 left-1.5 flex flex-col gap-0.5 overflow-hidden rounded-lg border-l-[3px] px-2 py-1.5 leading-tight"
                            style={{ top: `${(booking.startHour - HOURS[0]!) * 2.75 + 0.25}rem`, height: `${booking.hours * 2.75 - 0.35}rem`, borderColor: colour, background: `color-mix(in oklab, ${colour} 16%, var(--panel))` }}
                          >
                            <span className="truncate text-[0.78125rem] font-medium">{booking.label}</span>
                            <span className="text-muted-foreground truncate text-[0.6875rem]">
                              {booking.machine}
                              {booking.memberId ? ` · ${memberById(season, booking.memberId)?.name}` : ""}
                            </span>
                            <span className="num text-muted-foreground/70 mt-auto text-[0.625rem]">
                              {booking.startHour}:00 to {booking.startHour + booking.hours}:00
                            </span>
                          </div>
                        );
                      })}
                  </div>
                );
              })}
            </div>
          </div>
        </Section>
        {laterBookings.length > 0 ? (
          <Section label={t.workshop.upcoming} count={laterBookings.length}>
            {laterBookings.map((booking) => (
              <Row
                key={booking.id}
                leading={<span className="inline-block size-2 rounded-[2px]" style={{ background: MACHINE_COLOURS[booking.machine] ?? "var(--muted-foreground)" }} aria-hidden="true" />}
                title={`${booking.label} · ${booking.machine}`}
                meta={`${fill(t.workshop.week, { week: booking.week })} · ${t.workshop.days[booking.day]} ${booking.startHour}:00, ${booking.hours} h`}
                trailing={
                  <>
                    {booking.memberId ? <Who name={memberById(season, booking.memberId)?.name ?? "?"} /> : null}
                    <button type="button" onClick={() => removeBooking(booking.id)} className="text-muted-foreground hover:text-danger rounded-md p-1" aria-label={t.workshop.remove}>
                      <X className="size-3.5" />
                    </button>
                  </>
                }
              />
            ))}
          </Section>
        ) : null}
        <Section label={t.workshop.runs} count={season.runs.length} action={versions.length > 0 ? <LogMachiningRun /> : undefined}>
          {season.runs.map((run) => (
            <Row
              key={run.id}
              size="tall"
              leading={<span className={cn("size-2 rounded-full", run.result === "ok" ? "bg-ok" : "bg-danger")} aria-hidden="true" />}
              title={`${run.versionId} · ${run.toolpath} · ${run.machine}`}
              meta={run.result === "ok" ? `${run.machine}` : `${run.error}${run.fix ? `. ${t.workshop.columns.fix}: ${run.fix}` : ""} · ${t.workshop.handbook}`}
              trailing={
                <>
                  <Pill tone={run.result === "ok" ? "ok" : "danger"}>{t.workshop.results[run.result]}</Pill>
                  <span className="num text-muted-foreground hidden text-xs sm:inline">{run.date}</span>
                </>
              }
              href={`/app/car/v/${run.versionId}`}
            />
          ))}
        </Section>
       </Screen>
      </ViewTab>
    </ViewTabs>
  );
}

function Trend({ title, points, unit, format, target, color }: { title: string; points: { label: string; value: number; note?: string }[]; unit: string; format: (v: number) => string; target?: { value: number; label: string }; color?: string }) {
  return (
    <div className="min-w-0 px-3 py-3 md:px-4">
      <LineChart title={title} points={points} unit={unit} format={format} height={148} best="min" target={target} color={color} />
    </div>
  );
}




function RailFigure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="col-head">{label}</span>
      <span className="num text-[0.8125rem] font-medium">{value}</span>
    </div>
  );
}

/**
 * Which version the viewer compares against: the one before by default, any other on request.
 * The pick is in the address, so a comparison can be shared as a link.
 */
function ComparePicker({ versions, selected, against }: { versions: Version[]; selected: Version; against: Version | undefined }) {
  const plan = usePlan((state) => state.plan);
  const others = versions.filter((version) => version.id !== selected.id);
  if (others.length === 0) return null;
  return (
    <label className="text-muted-foreground flex items-center gap-2 px-1 text-xs">
      {t.viewer.compareWith}
      <select
        value={against?.id ?? ""}
        onChange={(event) => replaceQuery({ tab: "viewer", version: selected.id, against: event.target.value })}
        className="border-border/60 text-foreground h-7 rounded-md border bg-transparent px-1.5 text-xs outline-none"
      >
        {others.map((version) => (
          <option key={version.id} value={version.id}>
            {version.id} · {version.name}
            {pairOpens(plan, versions, version.id, selected.id) ? "" : ` (${messages.billing.pro})`}
          </option>
        ))}
      </select>
    </label>
  );
}

/** An older version on Free: its figures stay, and the 3D model waits for Pro. */
function LockedVersion({ version }: { version: Version }) {
  return (
    <div className="bg-panel border-border/50 flex flex-col gap-4 rounded-2xl border p-4">
      <div className="flex items-baseline gap-2">
        <span className="num text-brand-foreground metric-sm">{version.id}</span>
        <span className="row-title truncate">{version.name}</span>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:max-w-md">
        <RailFigure label={t.versions.columns.mass} value={`${version.massG.toFixed(1)} g`} />
        <RailFigure label={t.versions.columns.drag} value={version.dragN.toFixed(3)} />
        <RailFigure label={t.versions.columns.best} value={version.bestS > 0 ? `${version.bestS.toFixed(3)} s` : "–"} />
      </div>
      <ProNote feature="carHistory" />
    </div>
  );
}

/** The design's own targets for mass and drag, drawn on the version trends. */
function TargetsDialog() {
  const race = useSeason((state) => state.season.race);
  const setDesignTargets = useSeason((state) => state.setDesignTargets);
  const c = messages.car.targets;
  return (
    <QuickDialog
      trigger={
        <Button variant="ghost" size="xs">
          {c.set}
        </Button>
      }
      title={c.dialog.title}
      description={c.dialog.description}
      fields={[
        { key: "mass", label: c.mass, type: "number", initial: race.massG ? String(race.massG) : "" },
        { key: "drag", label: c.drag, type: "number", initial: race.dragN ? String(race.dragN) : "" },
      ]}
      submit={c.set}
      onSubmit={(values) => {
        const read = (text: string | undefined) => (text?.trim() ? Number(text) : null);
        const mass = read(values.mass);
        const drag = read(values.drag);
        setDesignTargets({ massG: mass !== null && mass > 0 ? mass : null, dragN: drag !== null && drag > 0 ? drag : null });
      }}
      success={c.saved}
    />
  );
}

/** Puts a machine on the calendar, refusing a slot that overlaps one already booked on it. */
function BookSlot() {
  const season = useSeason((state) => state.season);
  const addBooking = useSeason((state) => state.addBooking);
  const w = t.workshop.bookDialog;
  const machines = [...new Set(season.bookings.map((booking) => booking.machine))];
  return (
    <QuickDialog
      trigger={<Button size="xs">{t.workshop.book}</Button>}
      title={w.title}
      description={w.description}
      fields={[
        { key: "machine", label: w.machine, placeholder: w.machinePlaceholder, initial: machines[0] ?? "", required: true },
        { key: "week", label: w.week, type: "number", initial: String(season.team.week), required: true },
        { key: "day", label: w.day, type: "select", options: t.workshop.days.map((day, index) => ({ value: String(index), label: day })) },
        { key: "start", label: w.start, type: "select", options: HOURS.map((hour) => ({ value: String(hour), label: `${hour}:00` })) },
        { key: "hours", label: w.hours, type: "number", initial: "2", required: true },
        { key: "label", label: w.label, placeholder: w.labelPlaceholder, required: true },
      ]}
      submit={w.submit}
      onSubmit={(values) => {
        const machine = values.machine!.trim();
        const week = Math.max(1, Math.round(Number(values.week) || season.team.week));
        const day = Number(values.day) || 0;
        const startHour = Number(values.start) || HOURS[0]!;
        const hours = Math.min(8, Math.max(1, Math.round(Number(values.hours) || 1)));
        const clash = season.bookings.find((booking) => booking.machine.toLowerCase() === machine.toLowerCase() && booking.week === week && booking.day === day && booking.startHour < startHour + hours && startHour < booking.startHour + booking.hours);
        if (clash) return fill(w.clash, { machine, label: clash.label });
        addBooking({ machine, week, day, startHour, hours, label: values.label!.trim(), memberId: season.me, versionId: season.build.versionId || null });
      }}
      success={(values) => fill(w.saved, { machine: values.machine?.trim() ?? "" })}
    />
  );
}

/** Logs a run on a machine; a failed run with its fix files itself in the handbook. */
function LogMachiningRun() {
  const season = useSeason((state) => state.season);
  const logMachiningRun = useSeason((state) => state.logMachiningRun);
  const r = t.workshop.runDialog;
  const machines = [...new Set([...season.runs.map((run) => run.machine), ...season.bookings.map((booking) => booking.machine)])];
  return (
    <QuickDialog
      trigger={
        <Button variant="ghost" size="xs">
          <Plus />
          {t.workshop.logRun}
        </Button>
      }
      title={r.title}
      description={r.description}
      fields={[
        { key: "version", label: r.version, type: "select", options: season.versions.map((version) => ({ value: version.id, label: `${version.id} · ${version.name}` })) },
        { key: "machine", label: r.machine, initial: machines[0] ?? "", required: true },
        { key: "toolpath", label: r.toolpath, required: true },
        { key: "result", label: r.result, type: "select", options: (["ok", "failed"] as const).map((result) => ({ value: result, label: t.workshop.results[result] })) },
        { key: "error", label: r.error },
        { key: "fix", label: r.fix },
      ]}
      submit={r.submit}
      onSubmit={(values) => {
        logMachiningRun({ versionId: values.version!, machine: values.machine!.trim(), toolpath: values.toolpath!.trim(), result: values.result === "failed" ? "failed" : "ok", error: values.error?.trim() ?? "", fix: values.fix?.trim() ?? "" });
      }}
      success={r.saved}
    />
  );
}

/** What the version tabs show before a team has a version: what one is, and the button to add it. */
function NoVersion() {
  const addVersion = useSeason((state) => state.addVersion);
  const n = t.versions.empty;
  return (
    <Screen>
      <div className="bg-panel border-border/50 flex max-w-xl flex-col items-start gap-3 rounded-xl border px-5 py-5">
        <h2 className="text-[0.9375rem] font-medium">{n.title}</h2>
        <p className="text-muted-foreground text-sm text-pretty">{n.body}</p>
        <QuickDialog
          trigger={<Button size="sm">{t.versions.new}</Button>}
          title={t.versions.newDialog.title}
          description={t.versions.newDialog.body}
          fields={[
            { key: "name", label: t.versions.newDialog.name, placeholder: t.versions.newDialog.namePlaceholder, required: true },
            { key: "notes", label: t.versions.newDialog.notes, placeholder: t.versions.newDialog.notesPlaceholder },
          ]}
          submit={t.versions.newDialog.submit}
          onSubmit={(values) => {
            addVersion({ name: values.name!.trim(), notes: values.notes?.trim() ?? "" });
          }}
          success={(values) => fill(t.versions.newDialog.added, { name: values.name!.trim() })}
        />
      </div>
    </Screen>
  );
}
