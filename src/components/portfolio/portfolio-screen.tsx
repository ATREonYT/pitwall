"use client";

import { Camera, FileText, Lightbulb, Paperclip, Plus, Sparkles } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CoverageMap } from "@/components/charts/coverage-map";
import { Segmented } from "@/components/charts/segmented";
import { ChartTip } from "@/components/charts/tip";
import { Button } from "@/components/ui/button";
import { Row, Section } from "@/components/workspace/row";
import { Pill } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { fill, messages } from "@/lib/messages";
import { checklistCoverage, evidenceByWeek, memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Evidence } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const t = messages.screens.portfolio;
const ICON: Record<Evidence["type"], ReactNode> = {
  photo: <Camera className="size-3.5" aria-hidden="true" />,
  note: <FileText className="size-3.5" aria-hidden="true" />,
  decision: <Lightbulb className="size-3.5" aria-hidden="true" />,
  file: <Paperclip className="size-3.5" aria-hidden="true" />,
};

/**
 * Portfolio (SPEC §4.6) on the season: evidence over the season and by day, the judging criteria
 * as a coverage map with a None / Thin / Solid status per criterion, and exports against page budgets.
 */
export function PortfolioScreen() {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const [gapsOnly, setGapsOnly] = useState(false);
  const [hover, setHover] = useState<{ section: string; week: number; px: number; py: number } | null>(null);
  const coverage = checklistCoverage(season);
  const byWeek = evidenceByWeek(season);
  const covered = coverage.reduce((sum, portfolio) => sum + portfolio.covered.filter((criterion) => criterion.has).length, 0);
  const total = coverage.reduce((sum, portfolio) => sum + portfolio.covered.length, 0);
  const tabs = [
    { value: "evidence", label: t.tabs.evidence },
    { value: "checklist", label: t.tabs.checklist },
    { value: "exports", label: t.tabs.exports },
  ];
  const evidenceFor = (tag: string) => season.evidence.filter((entry) => season.evidenceTags[entry.id] === tag);
  const days = [...new Set(season.evidence.map((entry) => entry.when))];

  function target(entry: Evidence): { href?: string; onClick?: () => void } {
    const link = entry.linked;
    if (!link) return {};
    if (link.type === "version") return { href: `/app/car/v/${link.id}` };
    if (link.type === "run") return { href: "/app/car?tab=workshop" };
    if (link.type === "task") return { onClick: () => open({ kind: "task", id: link.id }) };
    if (link.type === "milestone") return { onClick: () => open({ kind: "milestone", id: link.id }) };
    if (link.type === "sponsor") return { onClick: () => open({ kind: "sponsor", id: link.id }) };
    return {};
  }

  return (
    <ViewTabs
      title={t.title}
      tabs={tabs}
      defaultValue="evidence"
      actions={
        <Button size="sm">
          <Plus />
          {t.evidence.add}
        </Button>
      }
    >
      <ViewTab value="evidence" className="flex flex-col">
        <div className="relative border-b px-4 py-3 md:px-5" data-heat onPointerLeave={() => setHover(null)}>
          <div className="label-mono text-muted-foreground mb-2">{t.evidence.byWeek}</div>
          <div className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1 md:grid-cols-[11rem_1fr]">
            {season.portfolios.map((portfolio) => (
              <div key={portfolio.key} className="contents">
                <span className="truncate text-xs">{t.evidence.sections[portfolio.section]}</span>
                <div className="flex gap-0.5">
                  {(byWeek[portfolio.section] ?? []).map((count, index) => (
                    <button
                      key={index}
                      type="button"
                      aria-label={`W${index + 1}: ${count}`}
                      onPointerEnter={(event) => {
                        const box = event.currentTarget.getBoundingClientRect();
                        const wrap = event.currentTarget.closest("[data-heat]")?.getBoundingClientRect() ?? box;
                        setHover({ section: portfolio.section, week: index + 1, px: box.left - wrap.left + box.width / 2, py: box.top - wrap.top });
                      }}
                      className={cn("h-4 min-w-2 flex-1 rounded-[2px]", count >= 2 ? "bg-ok" : count === 1 ? "bg-ok/55" : "bg-accent", index + 1 === season.team.week && "ring-1 ring-foreground/40")}
                    />
                  ))}
                </div>
              </div>
            ))}
            <span />
            <div className="flex justify-between">
              <span className="num text-muted-foreground text-[10px]">W1</span>
              <span className="num text-muted-foreground text-[10px]">W{season.team.totalWeeks}</span>
            </div>
          </div>
          {hover ? <ChartTip x={hover.px} y={hover.py} width={900} title={`W${hover.week} · ${t.evidence.sections[hover.section as keyof typeof t.evidence.sections]}`} rows={[{ label: "", value: (byWeek[hover.section]?.[hover.week - 1] ?? 0) === 1 ? t.evidence.item : fill(t.evidence.items, { count: byWeek[hover.section]?.[hover.week - 1] ?? 0 }) }]} className="-translate-y-full" /> : null}
        </div>
        {days.map((day) => (
          <div key={day} className="grid grid-cols-[4rem_1fr] md:grid-cols-[5.5rem_1fr]">
            <div className="num text-muted-foreground row-hairline border-r px-4 py-3 text-xs md:px-5">{day}</div>
            <div className="flex flex-col">
              {season.evidence
                .filter((entry) => entry.when === day)
                .map((entry) => (
                  <Row
                    key={entry.id}
                    leading={<span className="text-muted-foreground">{ICON[entry.type]}</span>}
                    title={entry.title}
                    meta={`${memberById(season, entry.byId)?.name ?? ""}${entry.linked ? ` · ${t.evidence.linked}: ${entry.linked.type} ${entry.linked.id}` : ""}`}
                    trailing={
                      <>
                        <Pill>{t.evidence.types[entry.type]}</Pill>
                        <Pill tone="brand" className="hidden sm:inline-flex">
                          {t.evidence.sections[entry.section]}
                        </Pill>
                      </>
                    }
                    {...target(entry)}
                  />
                ))}
            </div>
          </div>
        ))}
      </ViewTab>

      <ViewTab value="checklist" className="flex flex-col">
        <div className="flex items-center gap-3 border-b px-4 py-2 md:px-5">
          <span className="font-display text-[28px] leading-none font-bold">
            {covered}
            <span className="text-muted-foreground">/{total}</span>
          </span>
          <span className="text-muted-foreground text-xs">{t.checklist.criteria}</span>
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs">
            <input type="checkbox" checked={gapsOnly} onChange={(event) => setGapsOnly(event.target.checked)} className="accent-brand size-3.5" />
            {t.checklist.gapsOnly}
          </label>
        </div>
        {season.portfolios.map((portfolio) => {
          const cov = coverage.find((entry) => entry.key === portfolio.key)!;
          const done = cov.covered.filter((criterion) => criterion.has).length;
          const rows = cov.covered
            .map((criterion) => ({ ...criterion, items: evidenceFor(criterion.tag) }))
            .filter((criterion) => !gapsOnly || criterion.items.length < 2)
            .sort((a, b) => (gapsOnly ? a.items.length - b.items.length : 0));
          return (
            <Section
              key={portfolio.key}
              label={`${t.evidence.sections[portfolio.section]} · ${fill(t.checklist.budget, { pages: portfolio.pages })}`}
              action={
                <div className="flex items-center gap-3">
                  <span className="num text-muted-foreground hidden text-xs sm:inline">{fill(t.checklist.covered, { done, total: cov.covered.length })}</span>
                  <Button variant="ghost" size="xs" className="text-brand-foreground" disabled title={messages.workspace.none}>
                    <Sparkles />
                    {t.checklist.review}
                  </Button>
                </div>
              }
            >
              <div className="row-hairline flex items-center gap-3 px-4 py-2.5 md:px-5">
                <CoverageMap cells={cov.covered.map((criterion) => ({ id: criterion.tag, title: criterion.title, count: evidenceFor(criterion.tag).length }))} />
                <Segmented done={done} total={cov.covered.length} tone="ok" className="ml-auto w-24" label={t.checklist.criteria} />
              </div>
              {rows.map((criterion) => {
                const status = criterion.items.length >= 2 ? "solid" : criterion.items.length === 1 ? "thin" : "none";
                const latest = criterion.items[criterion.items.length - 1];
                return (
                  <div key={criterion.tag} className="row-hairline grid grid-cols-[4rem_1fr_auto] items-center gap-3 px-4 py-2 md:grid-cols-[4rem_1fr_10rem_auto] md:px-5">
                    <Pill tone={status === "solid" ? "ok" : status === "thin" ? "muted" : "warn"} className="justify-self-start">{t.checklist.status[status]}</Pill>
                    <div className="min-w-0">
                      <div className={cn("truncate text-[13px]", status === "none" ? "text-muted-foreground" : "font-medium")}>{criterion.title}</div>
                      <div className="num text-muted-foreground truncate text-[11px]">
                        {criterion.tag}
                        {latest ? ` · ${t.checklist.latest}: ${latest.title} · ${latest.when}` : ""}
                      </div>
                    </div>
                    <div className="hidden items-center gap-1 md:flex">
                      {criterion.items.slice(0, 5).map((entry) => (
                        <span key={entry.id} title={entry.title} className="bg-accent text-muted-foreground inline-flex size-6 items-center justify-center rounded-[3px]">
                          {ICON[entry.type]}
                        </span>
                      ))}
                    </div>
                    <span className="num text-muted-foreground text-xs">{fill(t.checklist.evidenceCount, { count: criterion.items.length })}</span>
                  </div>
                );
              })}
            </Section>
          );
        })}
      </ViewTab>

      <ViewTab value="exports" className="flex flex-col">
        {season.portfolios.map((portfolio) => {
          const history = season.exports.filter((record) => record.portfolioKey === portfolio.key);
          const lastExport = history[0];
          const since = season.evidence.filter((entry) => entry.section === portfolio.section).length - (lastExport ? Math.max(0, season.evidence.filter((entry) => entry.section === portfolio.section).length - 2) : 0);
          return (
            <Section key={portfolio.key} label={t.evidence.sections[portfolio.section]} action={<Button variant="outline" size="xs" disabled title={t.exports.soon}>{t.exports.generate}</Button>}>
              <div className="row-hairline flex flex-wrap items-center gap-3 px-4 py-2.5 md:px-5">
                <Segmented done={portfolio.draftPages} total={portfolio.pages} tone="brand" className="w-32" label={t.exports.budget.replace("{used}", String(portfolio.draftPages)).replace("{limit}", String(portfolio.pages))} />
                <span className="num text-xs">{fill(t.exports.budget, { used: portfolio.draftPages, limit: portfolio.pages })}</span>
                <span className="num text-muted-foreground ml-auto text-xs">{fill(t.exports.since, { count: Math.max(0, since) })}</span>
              </div>
              {history.length ? (
                history.map((record) => <Row key={record.id} leading={<FileText className="text-muted-foreground size-4" aria-hidden="true" />} title={record.label} meta={`${record.when} · ${record.pages} ${t.exports.pagesWord} · ${t.exports.by} ${memberById(season, record.byId)?.name ?? ""}`} trailing={<Pill>{t.exports.draft}</Pill>} />)
              ) : (
                <div className="text-muted-foreground px-4 py-3 text-xs md:px-5">{t.exports.history}: {messages.workspace.none}</div>
              )}
            </Section>
          );
        })}
        <Section label={t.exports.history}>
          {t.exports.items.map((item) => (
            <Row key={item.key} leading={<FileText className="text-muted-foreground size-4" aria-hidden="true" />} title={item.title} meta={item.note} trailing={<Button variant="outline" size="xs" disabled title={t.exports.soon}>{t.exports.generate}</Button>} />
          ))}
        </Section>
      </ViewTab>
    </ViewTabs>
  );
}
