"use client";

import { Camera, FileText, Lightbulb, Paperclip, Plus, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Row, Section } from "@/components/workspace/row";
import { Meter, Stat, StatStrip } from "@/components/workspace/stat";
import { Pill, StatusIcon } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { messages } from "@/lib/messages";
import { checklistCoverage, memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Evidence } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";

const t = messages.screens.portfolio;
const ICON: Record<string, ReactNode> = {
  photo: <Camera className="text-muted-foreground size-4" aria-hidden="true" />,
  note: <FileText className="text-muted-foreground size-4" aria-hidden="true" />,
  decision: <Lightbulb className="text-brand-foreground size-4" aria-hidden="true" />,
  file: <Paperclip className="text-muted-foreground size-4" aria-hidden="true" />,
};

/** Portfolio (SPEC §4.6) on the season: evidence linked to its source, the checklist computed from tags, exports. */
export function PortfolioScreen() {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const coverage = checklistCoverage(season);
  const covered = coverage.reduce((sum, portfolio) => sum + portfolio.covered.filter((criterion) => criterion.has).length, 0);
  const total = coverage.reduce((sum, portfolio) => sum + portfolio.covered.length, 0);
  const tabs = [
    { value: "evidence", label: t.tabs.evidence },
    { value: "checklist", label: t.tabs.checklist },
    { value: "exports", label: t.tabs.exports },
  ];
  /** Where an evidence row goes: a page for versions and runs, a drawer for the rest. */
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
        <Button size="sm" className="rounded-full">
          <Plus />
          {t.evidence.add}
        </Button>
      }
    >
      <ViewTab value="evidence" className="flex flex-col">
        {season.evidence.map((entry) => (
          <Row
            key={entry.id}
            leading={ICON[entry.type]}
            title={entry.title}
            meta={`${memberById(season, entry.byId)?.name ?? ""} · ${entry.when}${entry.linked ? ` · ${entry.linked.type} ${entry.linked.id}` : ""}`}
            trailing={
              <>
                <Pill>{t.evidence.types[entry.type]}</Pill>
                <Pill tone="brand" className="hidden sm:inline-flex">{t.evidence.sections[entry.section]}</Pill>
              </>
            }
            {...target(entry)}
          />
        ))}
      </ViewTab>
      <ViewTab value="checklist" className="flex flex-col">
        <StatStrip>
          <Stat label={t.checklist.criteria} value={`${covered} / ${total}`} tone="brand">
            <Meter value={covered} max={total} className="mt-2" />
          </Stat>
        </StatStrip>
        {season.portfolios.map((portfolio) => {
          const cov = coverage.find((entry) => entry.key === portfolio.key)!;
          const done = cov.covered.filter((criterion) => criterion.has).length;
          return (
            <Section
              key={portfolio.key}
              label={`${t.evidence.sections[portfolio.section]} · ${portfolio.pages} ${t.checklist.pages}`}
              count={done}
              action={
                <Button variant="ghost" size="xs" className="text-brand-foreground rounded-full">
                  <Sparkles />
                  {t.checklist.review}
                </Button>
              }
            >
              {cov.covered.map((criterion) => (
                <Row key={criterion.tag} leading={<StatusIcon status={criterion.has ? "done" : "todo"} label={criterion.has ? t.checklist.has : t.checklist.missing} />} title={<span className={criterion.has ? undefined : "text-muted-foreground"}>{criterion.title}</span>} meta={`tag: ${criterion.tag}`} trailing={criterion.has ? null : <Pill tone="warn">{t.checklist.missing}</Pill>} />
              ))}
            </Section>
          );
        })}
      </ViewTab>
      <ViewTab value="exports" className="flex flex-col">
        {t.exports.items.map((item) => (
          <Row key={item.key} leading={<FileText className="text-muted-foreground size-4" aria-hidden="true" />} title={item.title} meta={item.note} trailing={<Button variant="outline" size="xs" className="rounded-full" disabled title={t.exports.soon}>{t.exports.generate}</Button>} />
        ))}
      </ViewTab>
    </ViewTabs>
  );
}
