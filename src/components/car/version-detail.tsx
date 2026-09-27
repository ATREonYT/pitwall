"use client";

import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/workspace/page-header";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Row, Screen, Section } from "@/components/workspace/row";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { Pill } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { SpecRecord, Version } from "@/lib/season/types";
import { cn } from "@/lib/utils";
import { carName } from "@/lib/car/names";
import { ruleLabel } from "@/lib/spec/rulesets";
import { AreaRow } from "@/components/workspace/view-tabs";
import { Comments } from "@/components/workspace/comments";
import { Connected } from "@/components/workspace/connected";
import { History } from "@/components/workspace/history";
import { HereNow } from "@/components/workspace/presence";
import { commentCount } from "@/lib/season/comments";

const t = messages.screens.car;

/** Version detail (SPEC §4.4): numbers, the decision and why, runs, scrutineering records, evidence, thread. */
export function VersionDetail({ id }: { id: string }) {
  const season = useSeason((state) => state.season);
  const version = season.versions.find((entry) => entry.id === id);
  if (!version) return <EmptyRow>{t.empty}</EmptyRow>;
  const runs = season.runs.filter((run) => run.versionId === version.id);
  const records = season.specRecords.filter((record) => record.versionId === version.id);
  const evidence = season.evidence.filter((entry) => entry.linked?.type === "version" && entry.linked.id === version.id);
  const thread = version.threadId ? season.channels.find((channel) => channel.id === version.threadId) : undefined;
  return (
    <div className="flex flex-col" data-area="engineering">
      <PageHeader
        title={`${version.id} · ${version.name}`}
        tabs={<AreaRow area="engineering" />}
        actions={
          <>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/app/car?tab=versions" aria-label={t.detail.back}>
                <ArrowLeft />
                {/* On a phone the arrow says it, so the three actions keep to one line. */}
                <span className="hidden sm:inline">{t.detail.back}</span>
              </Link>
            </Button>
            <EditVersion version={version} />
            <Button size="sm" asChild>
              <Link href={`/app/car?tab=spec&version=${version.id}`}>
                {t.tabs.spec}
                <ArrowUpRight />
              </Link>
            </Button>
          </>
        }
      />
      <Screen>
      <HereNow place={`car:${version.id}`} className="self-start" />
      <StatStrip>
        <Stat label={t.versions.columns.best} value={version.bestS > 0 ? version.bestS.toFixed(3) : "–"} unit={version.bestS > 0 ? "s" : undefined} tone="brand" />
        <Stat label={t.versions.columns.mass} value={version.massG.toFixed(1)} unit="g" />
        <Stat label={t.versions.columns.drag} value={version.dragN.toFixed(3)} unit="N" />
        <Stat label={t.detail.bbox} value={`${version.bboxMm.length.toFixed(0)}×${version.bboxMm.width.toFixed(0)}×${version.bboxMm.height.toFixed(0)}`} unit="mm" />
      </StatStrip>
      <Connected on={{ type: "version", id: version.id }} className="px-1" />
      <Section label={t.detail.data}>
        <Row title={t.versions.columns.date} trailing={<span className="num text-muted-foreground text-xs">{version.date}</span>} />
        <Row title={t.versions.columns.source} trailing={<Pill>{t.versions.sources[version.source]}</Pill>} />
        <Row title={`${version.parts} ${t.detail.parts}`} meta={t.detail.changelog + ": " + version.changelog} />
      </Section>
      <Section label={t.detail.decision}>
        <div className="px-3 py-3">
          <p className="row-title">{version.decision}</p>
          <p className="text-muted-foreground mt-1 text-[0.875rem]">
            <span className="label-quiet mr-2">{t.detail.why}</span>
            {version.why}
          </p>
        </div>
      </Section>
      <Section label={t.detail.runs} count={runs.length}>
        {runs.length === 0 ? <EmptyRow>{t.detail.noRuns}</EmptyRow> : null}
        {runs.map((run) => (
          <Row key={run.id} size="tall" leading={<span className={cn("size-2 rounded-full", run.result === "ok" ? "bg-ok" : "bg-danger")} aria-hidden="true" />} title={`${run.toolpath} · ${run.machine}`} meta={run.result === "ok" ? t.workshop.handbook : `${run.error}. ${t.workshop.columns.fix}: ${run.fix}`} trailing={<span className="text-muted-foreground text-xs">{run.date}</span>} />
        ))}
      </Section>
      <Section label={t.detail.records} count={records.length}>
        {records.length === 0 ? <EmptyRow>{t.detail.noRecords}</EmptyRow> : null}
        {records.map((record) => (
          <Row key={record.id} title={fill(t.detail.record, { passed: record.passed, total: record.total, penalty: record.penalty })} meta={recordMeta(record, season)} trailing={<span className="text-muted-foreground text-xs">{record.when}</span>} />
        ))}
      </Section>
      <Section label={t.detail.evidence} count={evidence.length}>
        {evidence.map((entry) => (
          <Row key={entry.id} title={entry.title} meta={`${memberById(season, entry.byId)?.name ?? ""} · ${entry.when}`} trailing={<Pill>{messages.screens.portfolio.evidence.types[entry.type]}</Pill>} href="/app/portfolio" />
        ))}
      </Section>
      <Section label={messages.workspace.comments.title} count={commentCount(season, { type: "version", id: version.id }).total || undefined} action={thread ? <Button variant="ghost" size="xs" className="text-brand-foreground" asChild><Link href={`/app/chat?channel=${thread.id}`}>{messages.workspace.openThread}</Link></Button> : undefined}>
        <div className="px-2 py-2">
          <Comments on={{ type: "version", id: version.id }} />
        </div>
      </Section>
      <Section label={messages.workspace.history.title}>
        <div className="px-3 py-3">
          <History on={{ type: "version", id: version.id }} />
        </div>
      </Section>
      </Screen>
    </div>
  );
}

/** Who checked, which car, and the rules it failed, for a record saved with them. */
function recordMeta(record: SpecRecord, season: ReturnType<typeof useSeason.getState>["season"]): string | undefined {
  if (!record.checkedById) return undefined;
  const who = memberById(season, record.checkedById)?.name ?? "?";
  const car = record.carId ? season.cars.find((entry) => entry.id === record.carId) : undefined;
  const line = car ? fill(t.detail.recordBy, { who, car: carName(car.label) }) : fill(t.detail.recordByCad, { who });
  // What was measured and wrong, not what nobody measured or what had no limit to check against.
  const failed = (record.rules ?? []).filter((rule) => !rule.pass && !rule.unset && rule.measured !== null).map((rule) => ruleLabel(rule.key));
  return failed.length > 0 ? `${line} · ${fill(t.detail.failed, { rules: failed.join(", ") })}` : line;
}

/** Corrects a version's figures and writes down its decision; the race model and the trends follow. */
function EditVersion({ version }: { version: Version }) {
  const updateVersion = useSeason((state) => state.updateVersion);
  const e = t.detail.editDialog;
  return (
    <QuickDialog
      trigger={
        <Button variant="outline" size="sm">
          {t.detail.edit}
        </Button>
      }
      title={fill(e.title, { version: version.id })}
      description={e.description}
      fields={[
        { key: "name", label: e.name, initial: version.name, required: true },
        { key: "mass", label: e.mass, type: "number", initial: String(version.massG), required: true },
        { key: "drag", label: e.drag, type: "number", initial: String(version.dragN), required: true },
        { key: "decision", label: e.decision, initial: version.decision },
        { key: "why", label: e.why, initial: version.why },
        { key: "changelog", label: e.changelog, initial: version.changelog },
      ]}
      submit={e.submit}
      onSubmit={(values) => {
        const massG = Number(values.mass?.replace(",", "."));
        const dragN = Number(values.drag?.replace(",", "."));
        if (!Number.isFinite(massG) || massG <= 0 || massG > 500 || !Number.isFinite(dragN) || dragN <= 0 || dragN > 2) return e.invalid;
        updateVersion(version.id, { name: values.name!.trim(), massG, dragN, decision: values.decision?.trim() ?? "", why: values.why?.trim() ?? "", changelog: values.changelog?.trim() ?? "" });
      }}
      success={fill(e.saved, { version: version.id })}
    />
  );
}
