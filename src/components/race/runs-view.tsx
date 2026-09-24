"use client";

import { useMemo } from "react";
import { RunsChart } from "@/components/race/runs-chart";
import { EditRun, ImportRuns, TrackDaysSection } from "@/components/race/track-days";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyRow, Screen, Section } from "@/components/workspace/row";
import { fill, messages } from "@/lib/messages";
import { versionRuns } from "@/lib/race/derive";
import { secs } from "@/lib/race/format";
import { useSeason } from "@/lib/season/store";
import type { TrackRun } from "@/lib/season/types";
import { cn } from "@/lib/utils";
import { carName } from "@/lib/car/names";

const t = messages.screens.race.runs;

const when = (daysAgo: number) => (daysAgo <= 0 ? t.today : daysAgo === 1 ? t.yesterday : fill(t.daysAgo, { days: daysAgo }));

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
  const where = (run: TrackRun) => [run.lane ? `${t.lane} ${run.lane}` : "", run.carId ? carName(carLabel.get(run.carId) ?? "?") : ""].filter(Boolean).join(" · ");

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
      <Section label={t.chartTitle} count={season.trackRuns.length}>
        <p className="text-muted-foreground px-2 pt-1 pb-3 text-xs text-pretty">{t.chartNote}</p>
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

      <Section label={t.byVersion} count={withRuns.length} flush>
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="col-head w-[22%]">{t.version}</TableHead>
              <TableHead className="col-head text-right">{t.best}</TableHead>
              <TableHead className="col-head text-right">{t.median}</TableHead>
              <TableHead className="col-head text-right">{t.spread}</TableHead>
              <TableHead className="col-head hidden text-right sm:table-cell">{t.runsHeader}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {withRuns.map((entry, index) => (
              <TableRow key={entry.version.id}>
                <TableCell className={cn("font-medium", index === 0 ? "text-foreground" : "text-muted-foreground")}>{entry.version.name}</TableCell>
                <TableCell className="num text-right">{secs(entry.bestS)}</TableCell>
                <TableCell className="num text-right">{secs(entry.medianS)}</TableCell>
                <TableCell className="num text-muted-foreground text-right">{Number.isNaN(entry.spreadS) ? "–" : `±${secs(entry.spreadS)}`}</TableCell>
                <TableCell className="num text-muted-foreground hidden text-right sm:table-cell">{entry.runs.length}</TableCell>
              </TableRow>
            ))}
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
              <TableHead className="w-9">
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
                <TableCell className="px-1 text-right">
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
