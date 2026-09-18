"use client";

import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/workspace/page-header";
import { EmptyRow, Row, Section } from "@/components/workspace/row";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { cn } from "@/lib/utils";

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
  const threadMessages = thread ? season.messages.filter((message) => message.channelId === thread.id) : [];
  return (
    <div className="flex flex-col">
      <PageHeader
        title={`${version.id} · ${version.name}`}
        example
        actions={
          <>
            <Button variant="ghost" size="sm" className="rounded-full" asChild>
              <Link href="/app/car">
                <ArrowLeft />
                {t.detail.back}
              </Link>
            </Button>
            <Button size="sm" className="rounded-full" asChild>
              <Link href={`/app/car?tab=spec&version=${version.id}`}>
                {t.tabs.spec}
                <ArrowUpRight />
              </Link>
            </Button>
          </>
        }
      />
      <StatStrip>
        <Stat label={t.versions.columns.best} value={version.bestS.toFixed(3)} unit="s" tone="brand" />
        <Stat label={t.versions.columns.mass} value={version.massG.toFixed(1)} unit="g" />
        <Stat label={t.versions.columns.drag} value={version.dragN.toFixed(3)} unit="N" />
        <Stat label={t.detail.bbox} value={`${version.bboxMm.length.toFixed(0)}×${version.bboxMm.width.toFixed(0)}×${version.bboxMm.height.toFixed(0)}`} unit="mm" />
      </StatStrip>
      <Section label={t.detail.data}>
        <Row title={t.versions.columns.date} trailing={<span className="num text-muted-foreground text-xs">{version.date}</span>} />
        <Row title={t.versions.columns.source} trailing={<Pill>{t.versions.sources[version.source]}</Pill>} />
        <Row title={`${version.parts} ${t.detail.parts}`} meta={t.detail.changelog + ": " + version.changelog} />
      </Section>
      <Section label={t.detail.decision}>
        <div className="row-hairline px-4 py-3 md:px-5">
          <p className="text-[13px] font-medium">{version.decision}</p>
          <p className="text-muted-foreground mt-1 text-[13px]">
            <span className="label-mono mr-2">{t.detail.why}</span>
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
          <Row key={record.id} title={fill(t.detail.record, { passed: record.passed, total: record.total, penalty: record.penalty })} trailing={<span className="text-muted-foreground text-xs">{record.when}</span>} />
        ))}
      </Section>
      <Section label={t.detail.evidence} count={evidence.length}>
        {evidence.map((entry) => (
          <Row key={entry.id} title={entry.title} meta={`${memberById(season, entry.byId)?.name ?? ""} · ${entry.when}`} trailing={<Pill>{messages.screens.portfolio.evidence.types[entry.type]}</Pill>} href="/app/portfolio" />
        ))}
      </Section>
      <Section label={t.detail.thread} count={threadMessages.length} action={thread ? <Button variant="ghost" size="xs" className="text-brand-foreground rounded-full" asChild><Link href={`/app/chat?channel=${thread.id}`}>{messages.workspace.openThread}</Link></Button> : undefined}>
        {threadMessages.slice(-3).map((message) => (
          <Row key={message.id} leading={<Who name={memberById(season, message.authorId)?.name ?? "?"} className="size-4 text-[9px]" />} title={<span className="font-normal">{message.body}</span>} trailing={<span className="num text-muted-foreground text-xs">{message.when}</span>} />
        ))}
      </Section>
    </div>
  );
}
