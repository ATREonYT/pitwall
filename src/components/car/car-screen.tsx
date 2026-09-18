import { Box, GitCompare, Plus } from "lucide-react";
import { SpecCheck } from "@/components/car/spec-check";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/workspace/callout";
import { Row, Section } from "@/components/workspace/row";
import {Pill } from "@/components/workspace/status";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { fill, messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.screens.car;
const d = messages.demo.car;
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

/** Car (SPEC §4.4): Versions, 3D viewer, Spec check, Workshop. Example data until T14 to T20. */
export function CarScreen() {
  const tabs = [
    { value: "versions", label: t.tabs.versions },
    { value: "viewer", label: t.tabs.viewer },
    { value: "spec", label: t.tabs.spec },
    { value: "workshop", label: t.tabs.workshop },
  ];
  const best = [...d.versions].reverse().map((v) => v.best);
  return (
    <ViewTabs title={t.title} tabs={tabs} defaultValue="versions" actions={<>
            <Button variant="ghost" size="sm" className="rounded-full">
              <GitCompare />
              {t.versions.compare}
            </Button>
            <Button size="sm" className="rounded-full">
              <Plus />
              {t.versions.new}
            </Button>
          </>}>

      <ViewTab value="versions" className="flex flex-col">
        <StatStrip>
          <Stat label={t.versions.best} value={d.versions[0]?.best.toFixed(3)} unit="s" tone="brand">
            <Sparkline values={best} />
          </Stat>
          <Stat label={t.versions.columns.mass} value={d.versions[0]?.mass.toFixed(1)} unit="g" />
          <Stat label={t.versions.columns.drag} value={d.versions[0]?.drag.toFixed(3)} unit="N" />
        </StatStrip>
        <div className="text-muted-foreground row-hairline hidden grid-cols-[1fr_5rem_6rem_5rem_5rem_6rem] gap-3 px-4 py-2 md:grid md:px-6">
          {(["name", "date", "source", "mass", "drag", "best"] as const).map((column) => (
            <span key={column} className={cn("label-mono", column !== "name" && column !== "date" && column !== "source" && "text-right")}>
              {t.versions.columns[column]}
            </span>
          ))}
        </div>
        {d.versions.map((version, index) => (
          <div key={version.id} className="row-hairline hover:bg-accent/40 grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 md:grid-cols-[1fr_5rem_6rem_5rem_5rem_6rem] md:px-6">
            <span className="flex min-w-0 flex-col">
              <span className="flex items-center gap-2 text-[13.5px] font-medium">
                <span className="num text-brand-foreground">{version.id}</span>
                <span className="truncate">{version.name}</span>
                {index === 0 ? <Pill tone="ok">{t.versions.best}</Pill> : null}
              </span>
              <span className="text-muted-foreground truncate text-xs">{version.decision}</span>
            </span>
            <span className="text-muted-foreground hidden text-xs md:block">{version.date}</span>
            <span className="hidden md:block">
              <Pill>{t.versions.sources[version.source as "upload" | "onshape" | "fusion"]}</Pill>
            </span>
            <span className="num hidden text-right text-sm md:block">{version.mass.toFixed(1)} g</span>
            <span className="num hidden text-right text-sm md:block">{version.drag.toFixed(3)}</span>
            <span className="num text-right text-sm font-semibold">{version.best.toFixed(3)} s</span>
          </div>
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
              {d.viewer.length.toFixed(1)} × {d.viewer.width.toFixed(1)} × {d.viewer.height.toFixed(1)} mm
            </div>
          </div>
          <div className="flex flex-col">
            <Row title={t.viewer.bbox} meta={`${d.viewer.length.toFixed(1)} × ${d.viewer.width.toFixed(1)} × ${d.viewer.height.toFixed(1)} mm`} trailing={<Pill tone="brand">{d.viewer.version}</Pill>} size="tall" />
            <Row title={`${d.viewer.parts} ${t.viewer.parts}`} meta={d.viewer.version} />
            <Row title={t.viewer.whatsNew} trailing={<Pill>{t.tabs.versions}</Pill>} />
            <Row title={t.viewer.exploded} />
            <div className="px-4 py-3 md:px-6">
              <Button size="sm" variant="outline" className="rounded-full">
                {t.viewer.send}
              </Button>
            </div>
          </div>
        </div>
      </ViewTab>

      <ViewTab value="spec">
        <SpecCheck initial={{ ...d.spec.measured, ...d.spec.booleans }} />
      </ViewTab>

      <ViewTab value="workshop" className="flex flex-col">
        <Section
          label={fill(t.workshop.week, { week: d.workshop.week })}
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
                  {d.workshop.bookings
                    .filter((booking) => booking.day === dayIndex)
                    .map((booking) => (
                      <div
                        key={booking.label}
                        className={cn("absolute right-1 left-1 flex flex-col overflow-hidden rounded-lg px-2 py-1 leading-tight", booking.machine === "CNC router" ? "bg-brand text-primary-foreground" : booking.machine === "" ? "bg-danger-dim text-danger" : "bg-accent text-foreground")}
                        style={{ top: `${(booking.start - HOURS[0]!) * 2.25}rem`, height: `${booking.hours * 2.25 - 0.2}rem` }}
                      >
                        <span className="truncate font-medium">{booking.label}</span>
                        <span className="truncate opacity-80">{booking.machine || ""}{booking.who ? ` · ${booking.who}` : ""}</span>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          </div>
        </Section>
        <Section label={t.workshop.runs} count={d.workshop.runs.length}>
          {d.workshop.runs.map((run) => (
            <Row
              key={run.id}
              size="tall"
              leading={<span className={cn("size-2 rounded-full", run.result === "ok" ? "bg-ok" : "bg-danger")} aria-hidden="true" />}
              title={`${run.version} · ${run.toolpath} · ${run.machine}`}
              meta={run.result === "ok" ? t.workshop.handbook : `${run.error}. ${t.workshop.columns.fix}: ${run.fix}`}
              trailing={
                <>
                  <Pill tone={run.result === "ok" ? "ok" : "danger"}>{t.workshop.results[run.result as "ok" | "failed"]}</Pill>
                  <span className="text-muted-foreground hidden text-xs sm:inline">{run.date}</span>
                </>
              }
            />
          ))}
        </Section>
      </ViewTab>
    </ViewTabs>
  );
}
