"use client";

import { Plus, TriangleAlert } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/workspace/callout";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Row, Section, SplitScreen } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { AERO_SPREAD_SHARE, aeroByVersion, dragAtReference } from "@/lib/car/engineering";
import { fill, messages } from "@/lib/messages";
import { raceSummary } from "@/lib/race/derive";
import { secs } from "@/lib/race/format";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { AeroResult } from "@/lib/season/types";
import { cn } from "@/lib/utils";

const t = messages.car.aero;
const METHODS: AeroResult["method"][] = ["cfd", "tunnel", "other"];
/** The band of drag a car of this class measures at 20 m/s (docs/research/build.md). */
const SANE_N: readonly [number, number] = [0.1, 0.35];

/**
 * Aero: every drag figure the team has, version by version. Each version's drag is the middle of
 * its figures, which is what goes to the race model; the step from the version before is priced in
 * race time with the model fitted to the team's own runs, so "0.009 N better" reads as hundredths.
 */
export function AeroView() {
  const season = useSeason((state) => state.season);
  const logAero = useSeason((state) => state.logAero);
  const byVersion = useMemo(() => aeroByVersion(season.aero), [season.aero]);
  const summary = useMemo(() => raceSummary(season), [season]);
  // Seconds a race for each newton of drag, from the model's own figure per 0.01 N.
  const perNewton = (summary.levers.find((lever) => lever.key === "drag")?.perUnitS ?? 0) / 0.01;
  const rows = season.versions.map((version, index) => {
    const aero = byVersion.get(version.id);
    const older = season.versions.slice(index + 1).find((entry) => byVersion.has(entry.id));
    const olderDrag = older ? byVersion.get(older.id)!.dragN : null;
    return { version, aero, older, deltaN: aero && olderDrag !== null ? aero.dragN - olderDrag : null };
  });
  const loose = rows.filter((row) => row.aero && row.aero.count > 1 && row.aero.spreadN > row.aero.dragN * AERO_SPREAD_SHARE);
  const odd = season.aero.filter((result) => {
    const drag = dragAtReference(result);
    return drag < SANE_N[0] || drag > SANE_N[1];
  });

  return (
    <SplitScreen
      main={
        <>
          <Section
            label={t.title}
            count={season.aero.length}
            action={
              <QuickDialog
                trigger={
                  <Button size="xs" variant="ghost">
                    <Plus />
                    {t.log}
                  </Button>
                }
                title={t.dialog.title}
                description={t.dialog.description}
                fields={[
                  { key: "version", label: t.dialog.version, type: "select", options: season.versions.map((version) => ({ value: version.id, label: `${version.id} · ${version.name}` })) },
                  { key: "method", label: t.dialog.method, type: "select", options: METHODS.map((method) => ({ value: method, label: t.methods[method] })) },
                  { key: "speed", label: t.dialog.speed, type: "number", initial: "20", required: true },
                  { key: "drag", label: t.dialog.drag, type: "number", required: true },
                  { key: "lift", label: t.dialog.lift, type: "number" },
                  { key: "setup", label: t.dialog.setup, placeholder: t.dialog.setupPlaceholder, initial: season.aero[0]?.setup ?? "" },
                  { key: "note", label: t.dialog.note },
                  { key: "evidence", label: t.dialog.evidence, type: "select", options: [{ value: "yes", label: messages.workspace.yes }, { value: "no", label: messages.workspace.no }] },
                ]}
                submit={t.dialog.submit}
                onSubmit={(values) => {
                  const drag = Number(values.drag);
                  const speed = Number(values.speed);
                  if (!Number.isFinite(drag) || drag < 0.01 || drag > 2 || !Number.isFinite(speed) || speed < 1 || speed > 60) return t.dialog.invalid;
                  const lift = values.lift?.trim() ? Number(values.lift) : null;
                  logAero(
                    { versionId: values.version!, method: values.method as AeroResult["method"], speedMs: speed, dragN: drag, liftN: lift !== null && Number.isFinite(lift) ? lift : null, setup: values.setup?.trim() ?? "", note: values.note?.trim() ?? "" },
                    values.evidence === "yes",
                  );
                }}
                success={(values) => fill(t.dialog.saved, { drag: Number(values.drag).toFixed(3), version: values.version ?? "" })}
              />
            }
          >
            <p className="text-muted-foreground px-2 pt-1 pb-2 text-xs text-pretty">{t.note}</p>
            <div className="text-muted-foreground hidden grid-cols-[minmax(0,1fr)_7rem_5rem_4.5rem_8rem] gap-3 px-3 py-1.5 md:grid">
              <span className="col-head">{t.columns.version}</span>
              <span className="col-head text-right">{t.columns.drag}</span>
              <span className="col-head text-right">{t.columns.spread}</span>
              <span className="col-head text-right">{t.columns.figures}</span>
              <span className="col-head text-right">{t.columns.worth}</span>
            </div>
            {rows.map(({ version, aero, deltaN }) => (
              <div key={version.id} className="row-item grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 md:grid-cols-[minmax(0,1fr)_7rem_5rem_4.5rem_8rem]">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="num text-brand-foreground text-sm">{version.id}</span>
                  <span className="row-title truncate">{version.name}</span>
                  {aero ? (
                    <span className="hidden gap-1 sm:flex">
                      {aero.methods.map((method) => (
                        <Pill key={method}>{t.methods[method]}</Pill>
                      ))}
                    </span>
                  ) : null}
                </span>
                <span className="num text-right text-[0.8125rem] font-semibold">{aero ? `${aero.dragN.toFixed(3)} N` : "–"}</span>
                <span className="num text-muted-foreground hidden text-right text-xs md:block">{aero && aero.count > 1 ? `±${aero.spreadN.toFixed(3)}` : "–"}</span>
                <span className="num text-muted-foreground hidden text-right text-xs md:block">{aero?.count ?? 0}</span>
                <span className={cn("num hidden text-right text-xs md:block", deltaN === null ? "text-muted-foreground" : deltaN < 0 ? "text-ok" : "text-danger")}>
                  {deltaN === null || !perNewton ? "–" : fill(t.worth, { time: `${deltaN < 0 ? "−" : "+"}${secs(Math.abs(deltaN * perNewton))}` })}
                </span>
              </div>
            ))}
          </Section>
          {loose.map((row) => (
            <Callout key={row.version.id} tone="warn" icon={<TriangleAlert className="text-warn size-4" />}>
              {fill(t.loose, { version: row.version.name })}
            </Callout>
          ))}
          {odd.length > 0 ? <Callout tone="warn" icon={<TriangleAlert className="text-warn size-4" />}>{t.sanity}</Callout> : null}
        </>
      }
      rail={
        <Section label={t.results} count={season.aero.length}>
          {season.aero.length === 0 ? <EmptyRow>{t.none}</EmptyRow> : null}
          {season.aero.slice(0, 12).map((result) => (
            <Row
              key={result.id}
              title={`${result.dragN.toFixed(3)} N${result.liftN !== null ? ` · ${fill(t.lift, { value: `${result.liftN < 0 ? "−" : ""}${Math.abs(result.liftN).toFixed(3)}` })}` : ""}`}
              meta={fill(t.resultMeta, { version: result.versionId, method: t.methods[result.method], speed: result.speedMs, setup: result.setup || "–" })}
              trailing={<Who name={memberById(season, result.byId)?.name ?? "?"} />}
            />
          ))}
        </Section>
      }
    />
  );
}
