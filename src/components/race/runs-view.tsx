"use client";

import { Fragment, useMemo } from "react";
import { RunsChart } from "@/components/race/runs-chart";
import { EditRun, ImportRuns, TrackDaysSection } from "@/components/race/track-days";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyRow, Screen, Section } from "@/components/workspace/row";
import { fill, messages } from "@/lib/messages";
import { changes, versionRuns } from "@/lib/race/derive";
import type { RunComparison } from "@/lib/race/noise";
import { secs } from "@/lib/race/format";
import { useSeason } from "@/lib/season/store";
import type { TrackRun } from "@/lib/season/types";
import { cn } from "@/lib/utils";
import { carName } from "@/lib/car/names";
import { RunCommentsButton } from "@/components/race/run-drawer";

const t = messages.screens.race.runs;

const when = (daysAgo: number) => (daysAgo <= 0 ? t.today : daysAgo === 1 ? t.yesterday : fill(t.daysAgo, { days: daysAgo }));

/** A version against the one before, in a phrase: the gap in averages, and whether it beats the scatter. */
function verdictText(comparison: RunComparison) {
  const gap = Number.isFinite(comparison.deltaS) ? fill(comparison.deltaS <= 0 ? t.quicker : t.slower, { delta: secs(Math.abs(comparison.deltaS)) }) : "";
  if (comparison.verdict === "few") {
    return <span className="text-muted-foreground">{[gap, fill(t.fewShort, { runs: comparison.runsNeeded ?? 3 })].filter(Boolean).join(", ")}</span>;
  }
  if (comparison.verdict === "noise") {
    return <span className="text-muted-foreground">{`${gap}, ${t.within}; ${comparison.runsNeeded ? fill(t.moreShort, { runs: comparison.runsNeeded }) : t.tinyShort}`}</span>;
  }
  return <span className={comparison.verdict === "quicker" ? "text-ok" : "text-danger"}>{`${gap}, ${t.beyond}`}</span>;
}

/**
 * The Runs view: every run off the gate, as a chart that shows each version's spread and a log
 * that keeps the notes. The table under the chart carries the same figures, so nothing needs
 * hovering to be read.
 */
export function RunsView() {
  const season = useSeason((state) => state.season);
  const versions = useMemo(() => versionRuns(season), [season]);
  const names = new Map(season.members.map((member) => [member.id, member.name]));
  const versionName = new Map(season.versions.map((version) => [version.id, version.name]));
  const starter = (run: TrackRun) => (run.starterId ? (names.get(run.starterId) ?? "") : "");
  const carLabel = new Map(season.cars.map((car) => [car.id, car.label]));
  const where = (run: TrackRun) =>
    [run.lane ? `${t.lane} ${run.lane}` : "", run.carId ? carName(carLabel.get(run.carId) ?? "?") : "", typeof run.cartridgeG === "number" ? fill(t.cartridge, { grams: run.cartridgeG.toFixed(1) }) : ""].filter(Boolean).join(" · ");
  const against = useMemo(() => changes(versions), [versions]);

  if (season.trackRuns.length === 0) {
    return (
      <Screen>
        <TrackDaysSection />
        <Section label={t.tableTitle} action={<ImportRuns />}>
          <EmptyRow>{t.empty}</EmptyRow>
        </Section>
      </Screen>
    );
  }

  const withRuns = versions.filter((entry) => entry.runs.length > 0);

  return (
    <Screen>
      <TrackDaysSection />
      <Section info={{ id: "race-runs-chart", body: t.chartNote }} label={t.chartTitle} count={season.trackRuns.length}>
        <div className="px-1 pb-2">
          <RunsChart
            versions={withRuns}
            targetS={season.race.targetS}
            labels={{
              title: t.chartTitle,
              keys: t.keys,
              target: (time) => fill(t.targetLine, { time }),
              tipTitle: (run, version) => `${version} · ${when(run.daysAgo)}`,
              tipRows: (run) => [
                { color: "var(--brand)", label: t.time, value: `${secs(run.timeS)} s` },
                { label: t.reaction, value: run.reactionS === null ? t.notTimed : `${secs(run.reactionS)} s` },
                ...(run.starterId ? [{ label: t.starter, value: starter(run) }] : []),
              ],
            }}
          />
        </div>
      </Section>

      <Section info={{ id: "race-runs-versions", body: t.byVersionNote, auto: true }} label={t.byVersion} count={withRuns.length} flush>
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="col-head w-[34%] sm:w-[22%]">{t.version}</TableHead>
              <TableHead className="col-head text-right">{t.best}</TableHead>
              <TableHead className="col-head text-right">{t.average}</TableHead>
              <TableHead className="col-head text-right">{t.spread}</TableHead>
              <TableHead className="col-head hidden text-right sm:table-cell">{t.runsHeader}</TableHead>
              <TableHead className="col-head hidden w-[30%] md:table-cell">{t.against}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {withRuns.map((entry, index) => {
              const change = against.get(entry.version.id);
              return (
                <Fragment key={entry.version.id}>
                  <TableRow className={cn("align-top", change && "border-b-0 md:border-b")}>
                    <TableCell className={cn("font-medium break-words whitespace-normal", index === 0 ? "text-foreground" : "text-muted-foreground")}>{entry.version.name}</TableCell>
                    <TableCell className="num text-right">{secs(entry.bestS)}</TableCell>
                    <TableCell className="num text-right">{secs(entry.meanS)}</TableCell>
                    <TableCell className="num text-muted-foreground text-right">{Number.isNaN(entry.spreadS) ? "–" : `±${secs(entry.spreadS)}`}</TableCell>
                    <TableCell className="num text-muted-foreground hidden text-right sm:table-cell">{entry.runs.length}</TableCell>
                    <TableCell className="hidden text-xs whitespace-normal md:table-cell">{change ? verdictText(change.comparison) : "–"}</TableCell>
                  </TableRow>
                  {/* On a phone the verdict gets the whole width under its version; wider screens give it a column. */}
                  {change ? (
                    <TableRow className="hover:bg-transparent md:hidden">
                      <TableCell colSpan={5} className="pt-0 text-xs whitespace-normal">
                        {verdictText(change.comparison)}
                      </TableCell>
                    </TableRow>
                  ) : null}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </Section>

      <Section label={t.tableTitle} count={season.trackRuns.length} action={<ImportRuns />} flush>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="col-head">{t.when}</TableHead>
              <TableHead className="col-head">{t.version}</TableHead>
              <TableHead className="col-head text-right">{t.time}</TableHead>
              <TableHead className="col-head text-right">{t.reaction}</TableHead>
              <TableHead className="col-head hidden md:table-cell">{t.starter}</TableHead>
              <TableHead className="col-head hidden md:table-cell">{t.note}</TableHead>
              <TableHead className="w-20">
                <span className="sr-only">{t.edit}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {season.trackRuns.map((run) => (
              <TableRow key={run.id} className="align-top">
                <TableCell className="text-muted-foreground whitespace-nowrap">{when(run.daysAgo)}</TableCell>
                <TableCell className="whitespace-normal">
                  <span className="font-medium">{versionName.get(run.versionId) ?? run.versionId}</span>
                  {where(run) ? <span className="text-muted-foreground mt-0.5 block text-xs">{where(run)}</span> : null}
                  {run.note ? <span className="text-muted-foreground mt-0.5 block text-xs text-pretty md:hidden">{run.note}</span> : null}
                </TableCell>
                <TableCell className="num text-right font-medium">{secs(run.timeS)}</TableCell>
                <TableCell className="num text-muted-foreground text-right">{run.reactionS === null ? "–" : secs(run.reactionS)}</TableCell>
                <TableCell className="text-muted-foreground hidden md:table-cell">{starter(run) || "–"}</TableCell>
                <TableCell className="text-muted-foreground hidden max-w-80 whitespace-normal text-pretty md:table-cell">{run.note || "–"}</TableCell>
                <TableCell className="px-1 text-right whitespace-nowrap">
                  <RunCommentsButton run={run} />
                  <EditRun run={run} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </Screen>
  );
}
