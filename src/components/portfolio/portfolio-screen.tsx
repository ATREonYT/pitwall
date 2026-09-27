"use client";

import { Camera, FileText, Lightbulb, Paperclip, Sparkles } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CoverageMap } from "@/components/charts/coverage-map";
import { Segmented } from "@/components/charts/segmented";
import { ChartTip } from "@/components/charts/tip";
import { Button } from "@/components/ui/button";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { Row, Screen, Section } from "@/components/workspace/row";
import { Pill } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { fill, messages } from "@/lib/messages";
import { checklistCoverage, evidenceByWeek, memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Evidence, Portfolio } from "@/lib/season/types";
import { pageLimit } from "@/lib/portfolio/limits";
import { teamRuleset } from "@/lib/spec/team";
import { addDays, shortDate } from "@/lib/season/derive";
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
  const addEvidence = useSeason((state) => state.addEvidence);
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
  // Every checklist criterion once, so a piece of evidence can say what it counts towards.
  const criteria = [...new Map(season.portfolios.flatMap((portfolio) => portfolio.criteria).map((criterion) => [criterion.tag, criterion])).values()];
  const days = [...new Set(season.evidence.map((entry) => entry.when))];
  const ruleset = teamRuleset(season);
  const limitOf = (portfolio: Portfolio) => pageLimit(portfolio, ruleset);

  function target(entry: Evidence): { href?: string; onClick?: () => void } {
    const link = entry.linked;
    if (!link) return {};
    if (link.type === "version") return { href: `/app/car/v/${link.id}` };
    if (link.type === "run") return season.trackRuns.some((run) => run.id === link.id) ? { onClick: () => open({ kind: "run", id: link.id }) } : { href: "/app/car?tab=workshop" };
    if (link.type === "task") return { onClick: () => open({ kind: "task", id: link.id }) };
    if (link.type === "milestone") return { onClick: () => open({ kind: "milestone", id: link.id }) };
    if (link.type === "sponsor") return { onClick: () => open({ kind: "sponsor", id: link.id }) };
    return {};
  }

  return (
    <ViewTabs
      area="enterprise"
      title={t.title}
      subtitle={t.blurb}
      tabs={tabs}
      defaultValue="evidence"
      actions={
        <QuickDialog
          trigger={
            <Button size="sm">{t.evidence.add}</Button>
          }
          title={t.evidence.addDialog.title}
          description={t.evidence.addDialog.body}
          fields={[
            { key: "title", label: t.evidence.addDialog.name, placeholder: t.evidence.addDialog.namePlaceholder, required: true },
            { key: "type", label: t.evidence.addDialog.type, type: "select", options: (Object.keys(t.evidence.types) as (keyof typeof t.evidence.types)[]).map((key) => ({ value: key, label: t.evidence.types[key] })) },
            { key: "section", label: t.evidence.addDialog.section, type: "select", options: (Object.keys(t.evidence.sections) as (keyof typeof t.evidence.sections)[]).map((key) => ({ value: key, label: t.evidence.sections[key] })) },
            { key: "tag", label: t.evidence.addDialog.criterion, type: "select", options: [{ value: "", label: t.evidence.addDialog.noCriterion }, ...criteria.map((criterion) => ({ value: criterion.tag, label: criterion.title }))] },
          ]}
          submit={t.evidence.addDialog.submit}
          onSubmit={(values) => {
            addEvidence({ title: values.title!.trim(), type: values.type as Evidence["type"], section: values.section as Evidence["section"], linked: null, tag: values.tag || undefined });
          }}
          success={t.evidence.addDialog.added}
        />
      }
    >
      <ViewTab value="evidence">
       <Screen>
        <Section label={t.evidence.byWeek}>
        <div className="relative px-3 py-3" data-heat data-tour="portfolio" onPointerLeave={() => setHover(null)}>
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
                      className={cn("h-5 min-w-2 flex-1 rounded-md", count >= 2 ? "bg-ok" : count === 1 ? "bg-ok/55" : "bg-accent", index + 1 === season.team.week && "ring-1 ring-foreground/40")}
                    />
                  ))}
                </div>
              </div>
            ))}
            <span />
            <div className="flex justify-between">
              <span className="num text-muted-foreground text-[0.6875rem]">W1</span>
              <span className="num text-muted-foreground text-[0.6875rem]">W{season.team.totalWeeks}</span>
            </div>
          </div>
          {hover ? <ChartTip x={hover.px} y={hover.py} width={900} title={`W${hover.week} · ${t.evidence.sections[hover.section as keyof typeof t.evidence.sections]}`} rows={[{ label: "", value: (byWeek[hover.section]?.[hover.week - 1] ?? 0) === 1 ? t.evidence.item : fill(t.evidence.items, { count: byWeek[hover.section]?.[hover.week - 1] ?? 0 }) }]} className="-translate-y-full" /> : null}
        </div>
        </Section>
        <div className="grid gap-5 xl:grid-cols-2 [&>*]:min-w-0">
        {days.map((day) => (
          <Section key={day} label={day}>
            <div className="flex flex-col">
              {season.evidence
                .filter((entry) => entry.when === day)
                .map((entry) => (
                  <Row
                    key={entry.id}
                    leading={
                      entry.image ? (
                        // A session photo, kept small in the workspace until uploads go to team storage.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={entry.image} alt="" className="border-border/60 size-10 shrink-0 rounded-md border object-cover" />
                      ) : (
                        <span className="text-muted-foreground">{ICON[entry.type]}</span>
                      )
                    }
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
          </Section>
        ))}
        </div>
       </Screen>
      </ViewTab>

      <ViewTab value="checklist">
       <Screen>
        <div className="flex items-baseline gap-3 px-1">
          <span className="metric-xl">
            {covered}
            <span className="text-muted-foreground font-normal">/{total}</span>
          </span>
          <span className="col-head">{t.checklist.criteria}</span>
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs">
            <input type="checkbox" checked={gapsOnly} onChange={(event) => setGapsOnly(event.target.checked)} className="accent-brand size-3.5" />
            {t.checklist.gapsOnly}
          </label>
        </div>
        <div className="grid gap-5 2xl:grid-cols-2 [&>*]:min-w-0">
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
              label={`${t.evidence.sections[portfolio.section]} · ${limitOf(portfolio) ? fill(t.checklist.budget, { pages: limitOf(portfolio)!.pages }) : t.checklist.budgetUnknown}`}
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
              <div className="flex items-center gap-3 px-3 py-2.5">
                <CoverageMap cells={cov.covered.map((criterion) => ({ id: criterion.tag, title: criterion.title, count: evidenceFor(criterion.tag).length }))} />
                <Segmented done={done} total={cov.covered.length} tone="ok" className="ml-auto w-24" label={t.checklist.criteria} />
              </div>
              {rows.map((criterion) => {
                const status = criterion.items.length >= 2 ? "solid" : criterion.items.length === 1 ? "thin" : "none";
                const latest = criterion.items[criterion.items.length - 1];
                return (
                  <div key={criterion.tag} className="row-item hover:bg-accent/40 grid grid-cols-[4rem_1fr_auto] items-center gap-3 px-3 py-2 md:grid-cols-[4rem_1fr_10rem_auto]">
                    <Pill tone={status === "solid" ? "ok" : status === "thin" ? "muted" : "warn"} className="justify-self-start">{t.checklist.status[status]}</Pill>
                    <div className="min-w-0">
                      <div className={cn("truncate text-[0.875rem]", status === "none" ? "text-muted-foreground" : "row-title")}>{criterion.title}</div>
                      <div className="num text-muted-foreground truncate text-[0.75rem]">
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
        </div>
       </Screen>
      </ViewTab>

      <ViewTab value="exports">
       <Screen>
        <DeadlineNote />
        {season.portfolios.map((portfolio) => {
          const history = season.exports.filter((record) => record.portfolioKey === portfolio.key);
          const lastExport = history[0];
          const since = season.evidence.filter((entry) => entry.section === portfolio.section).length - (lastExport ? Math.max(0, season.evidence.filter((entry) => entry.section === portfolio.section).length - 2) : 0);
          const limit = limitOf(portfolio);
          const over = limit ? portfolio.draftPages - limit.pages : 0;
          return (
            <Section key={portfolio.key} label={t.evidence.sections[portfolio.section]} action={<span className="flex items-center gap-1"><PageLimitDialog portfolioKey={portfolio.key} pages={portfolio.pagesByTeam ? portfolio.pages : null} /><Button variant="outline" size="xs" disabled title={t.exports.soon}>{t.exports.generate}</Button></span>}>
              <div className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                {limit ? (
                  <>
                    <Segmented done={Math.min(portfolio.draftPages, limit.pages)} total={limit.pages} tone={over > 0 ? "danger" : "brand"} className="w-32" label={fill(t.exports.budget, { used: portfolio.draftPages, limit: limit.pages })} />
                    <span className="num text-xs">{fill(t.exports.budget, { used: portfolio.draftPages, limit: limit.pages })}</span>
                    <span className="text-muted-foreground text-xs">{limit.source === "rules" ? t.exports.fromRules : t.exports.fromTeam}</span>
                  </>
                ) : (
                  <span className="text-warn text-xs">{t.exports.noLimit}</span>
                )}
                <span className="num text-muted-foreground ml-auto text-xs">{fill(t.exports.since, { count: Math.max(0, since) })}</span>
              </div>
              {over > 0 ? <p className="text-danger px-3 pb-2 text-xs text-pretty">{fill(t.exports.over, { pages: over })}</p> : null}
              {history.length ? (
                history.map((record) => <Row key={record.id} leading={<FileText className="text-muted-foreground size-4" aria-hidden="true" />} title={record.label} meta={`${record.when} · ${record.pages} ${t.exports.pagesWord} · ${t.exports.by} ${memberById(season, record.byId)?.name ?? ""}`} trailing={<Pill>{t.exports.draft}</Pill>} />)
              ) : (
                <div className="text-muted-foreground px-3 py-3 text-xs">{t.exports.history}: {messages.workspace.none}</div>
              )}
            </Section>
          );
        })}
        <Section label={t.exports.history}>
          {t.exports.items.map((item) => (
            <Row key={item.key} leading={<FileText className="text-muted-foreground size-4" aria-hidden="true" />} title={item.title} meta={item.note} trailing={<Button variant="outline" size="xs" disabled title={t.exports.soon}>{t.exports.generate}</Button>} />
          ))}
        </Section>
       </Screen>
      </ViewTab>
    </ViewTabs>
  );
}

/** When the portfolios are due, and how far ahead of the event: a late one loses points. */
function DeadlineNote() {
  const team = useSeason((state) => state.season.team);
  const days = team.event.deadlineDaysOut;
  const text =
    days > 0
      ? fill(t.exports.due, { days, date: shortDate(addDays(new Date(`${team.today}T00:00:00Z`), days)), gap: team.event.daysOut - days, event: team.event.name })
      : days === 0
        ? t.exports.dueToday
        : t.exports.duePast;
  return <p className={cn("px-1 text-xs text-pretty", days <= 7 ? "text-warn" : "text-muted-foreground")}>{text}</p>;
}

/** The team's own page limit for a portfolio, from its event's rules, or back to the rule set's. */
function PageLimitDialog({ portfolioKey, pages }: { portfolioKey: string; pages: number | null }) {
  const setPortfolioPages = useSeason((state) => state.setPortfolioPages);
  const d = t.exports.limitDialog;
  return (
    <QuickDialog
      trigger={
        <Button variant="ghost" size="xs">
          {t.exports.setLimit}
        </Button>
      }
      title={d.title}
      description={d.description}
      fields={[{ key: "pages", label: d.field, initial: pages ? String(pages) : "" }]}
      submit={d.submit}
      onSubmit={(values) => {
        const raw = values.pages?.trim() ?? "";
        if (!raw) return void setPortfolioPages(portfolioKey, null);
        const value = Number(raw);
        if (!Number.isInteger(value) || value < 1 || value > 60) return d.invalid;
        setPortfolioPages(portfolioKey, value);
      }}
      success={d.saved}
    />
  );
}
