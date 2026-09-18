"use client";

import { Box, GitCompare, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SpecCheck } from "@/components/car/spec-check";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/workspace/callout";
import { Row, Section } from "@/components/workspace/row";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { Pill, Who } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { fill, messages } from "@/lib/messages";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { replaceQuery } from "@/lib/season/url";
import { cn } from "@/lib/utils";

const t = messages.screens.car;
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16];

function Sparkline({ values }: { values: number[] }) {
  const min = Math.min(...values), max = Math.max(...values);
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${max === min ? 50 : 90 - ((v - min) / (max - min)) * 80}`).join(" ");
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="h-8 w-24">
      <polyline points={points} fill="none" className="stroke-brand" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Car (SPEC §4.4) on the season: Versions, 3D viewer, Spec check, Workshop. */
export function CarScreen() {
  const season = useSeason((state) => state.season);
  const params = useSearchParams();
  const versions = season.versions;
  const latest = versions[0]!;
  const selectedId = params.get("version") ?? latest.id;
  const selected = versions.find((version) => version.id === selectedId) ?? latest;
  const best = [...versions].reverse().map((version) => version.bestS);
  const weekBookings = season.bookings.filter((booking) => booking.week === season.team.week);
  const laterBookings = season.bookings.filter((booking) => booking.week !== season.team.week);
  const tabs = [
    { value: "versions", label: t.tabs.versions },
    { value: "viewer", label: t.tabs.viewer },
    { value: "spec", label: t.tabs.spec },
    { value: "workshop", label: t.tabs.workshop },
  ];
  return (
    <ViewTabs
      title={t.title}
      tabs={tabs}
      defaultValue="versions"
      actions={
        <>
          <Button variant="ghost" size="sm" className="rounded-full">
            <GitCompare />
            {t.versions.compare}
          </Button>
          <Button size="sm" className="rounded-full">
            <Plus />
            {t.versions.new}
          </Button>
        </>
      }
    >
      <ViewTab value="versions" className="flex flex-col">
        <StatStrip>
          <Stat label={t.versions.best} value={latest.bestS.toFixed(3)} unit="s" tone="brand">
            <Sparkline values={best} />
          </Stat>
          <Stat label={t.versions.columns.mass} value={latest.massG.toFixed(1)} unit="g" />
          <Stat label={t.versions.columns.drag} value={latest.dragN.toFixed(3)} unit="N" />
        </StatStrip>
        <div className="text-muted-foreground row-hairline hidden grid-cols-[1fr_5rem_6rem_5rem_5rem_6rem] gap-3 px-4 py-2 md:grid md:px-5">
          {(["name", "date", "source", "mass", "drag", "best"] as const).map((column) => (
            <span key={column} className={cn("label-mono", column !== "name" && column !== "date" && column !== "source" && "text-right")}>
              {t.versions.columns[column]}
            </span>
          ))}
        </div>
        {versions.map((version, index) => (
          <Link key={version.id} href={`/app/car/v/${version.id}`} className="row-hairline hover:bg-accent/40 grid w-full grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 text-left transition-colors md:grid-cols-[1fr_5rem_6rem_5rem_5rem_6rem] md:px-5">
            <span className="flex min-w-0 flex-col">
              <span className="flex items-center gap-2 text-[13px] font-medium">
                <span className="num text-brand-foreground">{version.id}</span>
                <span className="truncate">{version.name}</span>
                {index === 0 ? <Pill tone="ok">{t.versions.best}</Pill> : null}
              </span>
              <span className="text-muted-foreground truncate text-xs">{version.decision} · {version.why}</span>
            </span>
            <span className="text-muted-foreground hidden text-xs md:block">{version.date}</span>
            <span className="hidden md:block"><Pill>{t.versions.sources[version.source]}</Pill></span>
            <span className="num hidden text-right text-sm md:block">{version.massG.toFixed(1)} g</span>
            <span className="num hidden text-right text-sm md:block">{version.dragN.toFixed(3)}</span>
            <span className="num text-right text-sm font-semibold">{version.bestS.toFixed(3)} s</span>
          </Link>
        ))}
      </ViewTab>

      <ViewTab value="viewer" className="flex flex-col">
        <Callout icon={<Box className="size-4" />}>{t.viewer.arrives}</Callout>
        <div className="grid md:grid-cols-[1fr_18rem]">
          <div className="bg-sidebar relative flex min-h-72 items-center justify-center border-b md:border-r md:border-b-0">
            <svg viewBox="0 0 320 120" className="w-72 max-w-full" aria-hidden="true">
              <path d="M18 78 L20 52 L112 34 L188 22 L232 26 L264 40 L300 18 L310 22 L276 50 L312 64 L310 84 Z" fill="none" className="stroke-brand" strokeWidth="1.5" />
              <circle cx="92" cy="88" r="14" fill="none" className="stroke-brand" strokeWidth="1.5" />
              <circle cx="252" cy="92" r="17" fill="none" className="stroke-brand" strokeWidth="1.5" />
              <rect x="10" y="10" width="300" height="100" fill="none" className="stroke-muted-foreground/50" strokeDasharray="3 4" />
            </svg>
            <div className="absolute top-3 right-3 flex gap-1">
              {(["front", "side", "top"] as const).map((preset) => (
                <Button key={preset} variant="ghost" size="xs" className="rounded-full">
                  {t.viewer.presets[preset]}
                </Button>
              ))}
            </div>
            <div className="num text-muted-foreground absolute bottom-3 left-3 text-xs">
              {selected.bboxMm.length.toFixed(1)} × {selected.bboxMm.width.toFixed(1)} × {selected.bboxMm.height.toFixed(1)} mm
            </div>
          </div>
          <div className="flex flex-col">
            <Row title={t.viewer.bbox} meta={`${selected.bboxMm.length.toFixed(1)} × ${selected.bboxMm.width.toFixed(1)} × ${selected.bboxMm.height.toFixed(1)} mm`} trailing={<Pill tone="brand">{selected.name}</Pill>} size="tall" />
            <Row title={`${selected.parts} ${t.viewer.parts}`} meta={selected.changelog} />
            <Row title={t.viewer.whatsNew} trailing={<Pill>{versions[1]?.id ?? ""}</Pill>} />
            <Row title={t.viewer.exploded} />
            <div className="px-4 py-3 md:px-5">
              <Button size="sm" variant="outline" className="rounded-full" onClick={() => replaceQuery({ tab: "spec", version: selected.id })}>
                {t.viewer.send}
              </Button>
            </div>
          </div>
        </div>
      </ViewTab>

      <ViewTab value="spec">
        <SpecCheck key={selected.id} version={selected} />
      </ViewTab>

      <ViewTab value="workshop" className="flex flex-col">
        <Section
          label={fill(t.workshop.week, { week: season.team.week })}
          action={
            <Button size="xs" className="rounded-full">
              <Plus />
              {t.workshop.book}
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <div className="grid min-w-[36rem] grid-cols-[2.5rem_repeat(5,minmax(0,1fr))] text-[11px]">
              <div className="border-r border-b" />
              {t.workshop.days.map((day) => (
                <div key={day} className="label-mono text-muted-foreground border-r border-b py-2 text-center last:border-r-0">
                  {day}
                </div>
              ))}
              <div className="border-r">
                {HOURS.map((hour) => (
                  <div key={hour} className="num text-muted-foreground flex h-9 items-start justify-end pr-1.5 pt-0.5">
                    {hour}
                  </div>
                ))}
              </div>
              {t.workshop.days.map((day, dayIndex) => (
                <div key={day} className="relative border-r last:border-r-0" style={{ height: `${HOURS.length * 2.25}rem` }}>
                  {HOURS.map((hour) => (
                    <div key={hour} className="h-9 border-b last:border-b-0" />
                  ))}
                  {weekBookings
                    .filter((booking) => booking.day === dayIndex)
                    .map((booking) => (
                      <div key={booking.id} className={cn("absolute right-1 left-1 flex flex-col overflow-hidden rounded-lg px-2 py-1 leading-tight", booking.machine === "CNC router" ? "bg-brand text-primary-foreground" : "bg-accent text-foreground")} style={{ top: `${(booking.startHour - HOURS[0]!) * 2.25}rem`, height: `${booking.hours * 2.25 - 0.2}rem` }}>
                        <span className="truncate font-medium">{booking.label}</span>
                        <span className="truncate opacity-80">{booking.machine}{booking.memberId ? ` · ${memberById(season, booking.memberId)?.name}` : ""}</span>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          </div>
        </Section>
        {laterBookings.length > 0 ? (
          <Section label={t.workshop.upcoming} count={laterBookings.length}>
            {laterBookings.map((booking) => (
              <Row key={booking.id} leading={<span className={cn("size-2 rounded-full", booking.machine === "CNC router" ? "bg-danger" : "bg-muted-foreground")} aria-hidden="true" />} title={`${booking.label} · ${booking.machine}`} meta={`${fill(t.workshop.week, { week: booking.week })} · ${t.workshop.days[booking.day]} ${booking.startHour}:00, ${booking.hours} h`} trailing={booking.memberId ? <Who name={memberById(season, booking.memberId)?.name ?? "?"} /> : null} />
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
                  <span className="text-muted-foreground hidden text-xs sm:inline">{run.date}</span>
                </>
              }
              href={`/app/car/v/${run.versionId}`}
            />
          ))}
        </Section>
      </ViewTab>
    </ViewTabs>
  );
}
