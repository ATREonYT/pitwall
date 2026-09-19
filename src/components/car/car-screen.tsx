"use client";

import { Box, GitCompare, Plus } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { useSearchParams } from "@/lib/workspace-navigation";
import { SpecCheck } from "@/components/car/spec-check";
import { LineChart } from "@/components/charts/line-chart";
import { Button } from "@/components/ui/button";
import { Row, Screen, Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { fill, messages } from "@/lib/messages";
import { addDays, memberById, shortDate, todayDate, weekStart } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { exampleRuleset } from "@/lib/spec/rulesets/example";
import type { Version } from "@/lib/season/types";
import { replaceQuery } from "@/lib/season/url";
import { cn } from "@/lib/utils";

const t = messages.screens.car;
const massRule = exampleRuleset.rules.find((rule) => rule.kind === "numeric" && rule.key === "mass_g");
const MASS_FLOOR_G = massRule && massRule.kind === "numeric" ? (massRule.min ?? 48) : 48;
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16];
const MACHINE_COLOURS: Record<string, string> = { "CNC router": "var(--cat-3)", "3D printer": "var(--cat-4)", "Test track": "var(--cat-2)" };

/** Car (SPEC §4.4) on the season: Versions with their trends, the drawing, Spec check, Workshop. */
export function CarScreen() {
  const season = useSeason((state) => state.season);
  const params = useSearchParams();
  const versions = season.versions;
  const latest = versions[0]!;
  const selectedId = params.get("version") ?? latest.id;
  const selected = versions.find((version) => version.id === selectedId) ?? latest;
  const ordered = [...versions].reverse();
  const fastest = versions.reduce((best, version) => (version.bestS < best.bestS ? version : best), latest);
  const weekBookings = season.bookings.filter((booking) => booking.week === season.team.week);
  const laterBookings = season.bookings.filter((booking) => booking.week !== season.team.week);
  const machines = [...new Set(season.bookings.map((booking) => booking.machine))];
  const tabs = [
    { value: "versions", label: t.tabs.versions },
    { value: "viewer", label: t.tabs.viewer },
    { value: "spec", label: t.tabs.spec },
    { value: "workshop", label: t.tabs.workshop },
  ];
  return (
    <ViewTabs
      title={t.title}
      subtitle={t.blurb}
      tabs={tabs}
      defaultValue="versions"
      actions={
        <>
          <Button variant="ghost" size="sm">
            <GitCompare />
            {t.versions.compare}
          </Button>
          <Button size="sm">
            <Plus />
            {t.versions.new}
          </Button>
        </>
      }
    >
      <ViewTab value="versions">
       <Screen>
        <div className="bg-panel border-border/50 grid gap-1 rounded-xl border p-1 md:grid-cols-3 [&>*]:min-w-0">
          <Trend title={`${t.versions.charts.best} · s`} unit=" s" points={ordered.map((v) => ({ label: v.id, value: v.bestS, note: v.name }))} format={(v) => v.toFixed(3)} />
          <Trend title={`${t.versions.charts.mass} · g`} unit=" g" points={ordered.map((v) => ({ label: v.id, value: v.massG, note: v.name }))} format={(v) => v.toFixed(1)} target={{ value: MASS_FLOOR_G, label: fill(t.versions.charts.floor, { value: MASS_FLOOR_G.toFixed(0) }) }} color="var(--cat-2)" />
          <Trend title={`${t.versions.charts.drag} · N`} unit=" N" points={ordered.map((v) => ({ label: v.id, value: v.dragN, note: v.name }))} format={(v) => v.toFixed(3)} color="var(--cat-3)" />
        </div>
        <div className="grid gap-5 min-[1600px]:grid-cols-[minmax(0,2.3fr)_minmax(19rem,1fr)] xl:gap-6 [&>*]:min-w-0">
          <div className="flex flex-col gap-5">
        <Section label={t.tabs.versions} count={versions.length}>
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
            <span className={cn("num text-right text-[0.8125rem] font-semibold", version.id === fastest.id && "text-cat-4")}>{version.bestS.toFixed(3)}</span>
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
                <RailFigure label={t.versions.columns.best} value={`${latest.bestS.toFixed(3)} s`} />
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
      </ViewTab>

      <ViewTab value="viewer">
       <Screen>
        <div className="grid gap-4 md:grid-cols-[1fr_18rem]">
          <div className="bg-panel border-border/50 relative flex min-h-80 flex-col overflow-hidden rounded-xl border">
            <div className="flex items-center gap-1 px-3 py-2">
              {(["front", "side", "top"] as const).map((preset) => (
                <button key={preset} type="button" className={cn("h-7 rounded-full px-3 text-xs", preset === "side" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {t.viewer.presets[preset]}
                </button>
              ))}
              <span className="label-mono text-muted-foreground ml-auto hidden sm:inline">{selected.id} · {selected.name}</span>
            </div>
            <Drawing version={selected} />
            <p className="text-muted-foreground flex items-center gap-2 px-3 py-2 text-[0.6875rem]">
              <Box className="size-3.5" aria-hidden="true" />
              {t.viewer.arrives}
            </p>
          </div>
          <div className="bg-panel border-border/50 flex flex-col rounded-xl border p-1">
            <Row title={t.viewer.bbox} meta={`${selected.bboxMm.length.toFixed(1)} × ${selected.bboxMm.width.toFixed(1)} × ${selected.bboxMm.height.toFixed(1)} mm`} trailing={<Pill tone="brand">{selected.id}</Pill>} size="tall" />
            <Row title={`${selected.parts} ${t.viewer.parts}`} meta={selected.changelog} size="tall" />
            <Row title={t.viewer.whatsNew} trailing={<Pill>{versions[versions.indexOf(selected) + 1]?.id ?? "—"}</Pill>} />
            <Row title={t.viewer.exploded} />
            <div className="px-3 py-3">
              <Button size="sm" variant="outline" onClick={() => replaceQuery({ tab: "spec", version: selected.id })}>
                {t.viewer.send}
              </Button>
            </div>
          </div>
        </div>
       </Screen>
      </ViewTab>

      <ViewTab value="spec">
        <SpecCheck key={selected.id} version={selected} />
      </ViewTab>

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
              <Button size="xs">
                <Plus />
                {t.workshop.book}
              </Button>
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
              <Row key={booking.id} leading={<span className="inline-block size-2 rounded-[2px]" style={{ background: MACHINE_COLOURS[booking.machine] ?? "var(--muted-foreground)" }} aria-hidden="true" />} title={`${booking.label} · ${booking.machine}`} meta={`${fill(t.workshop.week, { week: booking.week })} · ${t.workshop.days[booking.day]} ${booking.startHour}:00, ${booking.hours} h`} trailing={booking.memberId ? <Who name={memberById(season, booking.memberId)?.name ?? "?"} /> : null} />
            ))}
          </Section>
        ) : null}
        <Section label={t.workshop.runs} count={season.runs.length}>
          {season.runs.map((run) => (
            <Row
              key={run.id}
              size="tall"
              leading={<span className={cn("size-2 rounded-full", run.result === "ok" ? "bg-ok" : "bg-danger")} aria-hidden="true" />}
              title={`${run.versionId} · ${run.toolpath} · ${run.machine}`}
              meta={run.result === "ok" ? t.workshop.handbook : `${run.error}. ${t.workshop.columns.fix}: ${run.fix}`}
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

/** A side elevation scaled from the bounding box, with dimension lines like a drawing sheet. */
function Drawing({ version }: { version: Version }) {
  const { length, height } = version.bboxMm;
  const W = 700;
  const H = 280;
  const scale = Math.min((W - 180) / length, (H - 130) / height);
  const ox = 70;
  const oy = 36;
  const px = (mm: number) => ox + mm * scale;
  const py = (mm: number) => oy + (height - mm) * scale;
  const wheelbase = 128;
  const wheel = 29;
  const rearAxle = 30;
  const dims = messages.screens.car.viewer.dims;
  const body = `M${px(0)} ${py(8)} L${px(4)} ${py(height * 0.55)} L${px(length * 0.35)} ${py(height * 0.82)} L${px(length * 0.62)} ${py(height * 0.98)} L${px(length * 0.75)} ${py(height * 0.9)} L${px(length * 0.9)} ${py(height * 0.55)} L${px(length)} ${py(height * 0.42)} L${px(length)} ${py(6)} L${px(length * 0.86)} ${py(4)} L${px(length * 0.7)} ${py(10)} L${px(length * 0.3)} ${py(10)} L${px(length * 0.12)} ${py(4)} Z`;
  return (
    <div className="flex flex-1 items-center justify-center overflow-x-auto px-3 py-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full max-w-2xl" role="img" aria-label={messages.screens.car.viewer.drawing}>
        <defs>
          <pattern id="drawing-grid" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M16 0H0V16" fill="none" className="stroke-hairline" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#drawing-grid)" />
        <line x1={px(-10)} x2={px(length + 10)} y1={py(0)} y2={py(0)} className="stroke-muted-foreground/60" />
        <path d={body} fill="none" className="stroke-brand-foreground" strokeWidth={1.5} strokeLinejoin="round" />
        <circle cx={px(rearAxle)} cy={py(wheel / 2)} r={(wheel / 2) * scale} fill="none" className="stroke-brand-foreground" strokeWidth={1.5} />
        <circle cx={px(rearAxle + wheelbase)} cy={py(wheel / 2)} r={(wheel / 2) * scale} fill="none" className="stroke-brand-foreground" strokeWidth={1.5} />
        <circle cx={px(rearAxle)} cy={py(wheel / 2)} r={2} className="fill-brand-foreground" />
        <circle cx={px(rearAxle + wheelbase)} cy={py(wheel / 2)} r={2} className="fill-brand-foreground" />
        <Dim x1={px(0)} x2={px(length)} y={py(0) + 30} label={`${dims.length} ${length.toFixed(0)}`} />
        <Dim x1={px(rearAxle)} x2={px(rearAxle + wheelbase)} y={py(0) + 54} label={`${dims.wheelbase} ${wheelbase}`} />
        <Dim x1={px(rearAxle - wheel / 2)} x2={px(rearAxle + wheel / 2)} y={py(0) + 78} label={`${dims.wheel} ${wheel}`} />
        <DimV x={px(length) + 26} y1={py(height)} y2={py(0)} label={`${dims.height} ${height.toFixed(0)}`} />
        <text x={W - 8} y={H - 8} textAnchor="end" className="fill-muted-foreground font-mono text-[0.625rem]">
          mm
        </text>
      </svg>
    </div>
  );
}

function Dim({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  return (
    <g className="stroke-muted-foreground">
      <line x1={x1} x2={x1} y1={y - 22} y2={y + 4} strokeWidth={0.75} />
      <line x1={x2} x2={x2} y1={y - 22} y2={y + 4} strokeWidth={0.75} />
      <line x1={x1} x2={x2} y1={y} y2={y} strokeWidth={0.75} />
      <path d={`M${x1} ${y} l6 -3 v6 z M${x2} ${y} l-6 -3 v6 z`} className="fill-muted-foreground" stroke="none" />
      <text x={(x1 + x2) / 2} y={y - 4} textAnchor="middle" className="fill-foreground font-mono text-[0.625rem]" stroke="none">
        {label}
      </text>
    </g>
  );
}

function DimV({ x, y1, y2, label }: { x: number; y1: number; y2: number; label: string }) {
  return (
    <g className="stroke-muted-foreground">
      <line x1={x - 22} x2={x + 4} y1={y1} y2={y1} strokeWidth={0.75} />
      <line x1={x - 22} x2={x + 4} y1={y2} y2={y2} strokeWidth={0.75} />
      <line x1={x} x2={x} y1={y1} y2={y2} strokeWidth={0.75} />
      <path d={`M${x} ${y1} l-3 6 h6 z M${x} ${y2} l-3 -6 h6 z`} className="fill-muted-foreground" stroke="none" />
      <text x={x + 6} y={(y1 + y2) / 2} dy="0.35em" className="fill-foreground font-mono text-[0.625rem]" stroke="none">
        {label}
      </text>
    </g>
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
