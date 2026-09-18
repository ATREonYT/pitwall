import { Camera, FileText, Lightbulb, Paperclip, Plus, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Row, Section } from "@/components/workspace/row";
import { Pill, StatusIcon } from "@/components/workspace/status";
import { Meter, Stat, StatStrip } from "@/components/workspace/stat";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { messages } from "@/lib/messages";

const t = messages.screens.portfolio;
const d = messages.demo.portfolio;
const ICON: Record<string, ReactNode> = {
  photo: <Camera className="text-muted-foreground size-4" aria-hidden="true" />,
  note: <FileText className="text-muted-foreground size-4" aria-hidden="true" />,
  decision: <Lightbulb className="text-brand-foreground size-4" aria-hidden="true" />,
  file: <Paperclip className="text-muted-foreground size-4" aria-hidden="true" />,
};
type SectionKey = "design_engineering" | "project_management" | "enterprise";

/** Portfolio (SPEC §4.6): Evidence feed, Checklist per portfolio, Exports. Example data until T22 and T23. */
export function PortfolioScreen() {
  const covered = d.checklist.reduce((sum, p) => sum + p.criteria.filter((c) => c.has).length, 0);
  const total = d.checklist.reduce((sum, p) => sum + p.criteria.length, 0);
  const tabs = [
    { value: "evidence", label: t.tabs.evidence },
    { value: "checklist", label: t.tabs.checklist },
    { value: "exports", label: t.tabs.exports },
  ];
  return (
    <ViewTabs title={t.title} tabs={tabs} defaultValue="evidence" actions={<Button size="sm" className="rounded-full">
            <Plus />
            {t.evidence.add}
          </Button>}>
      <ViewTab value="evidence" className="flex flex-col">
        {d.evidence.map((item) => (
          <Row
            key={item.id}
            leading={ICON[item.type]}
            title={item.title}
            meta={`${item.by} · ${item.when}`}
            trailing={
              <>
                <Pill>{t.evidence.types[item.type as keyof typeof t.evidence.types]}</Pill>
                <Pill tone="brand" className="hidden sm:inline-flex">
                  {t.evidence.sections[item.section as SectionKey]}
                </Pill>
              </>
            }
          />
        ))}
      </ViewTab>
      <ViewTab value="checklist" className="flex flex-col">
        <StatStrip>
          <Stat label={t.checklist.criteria} value={`${covered} / ${total}`} tone="brand">
            <Meter value={covered} max={total} className="mt-2" />
          </Stat>
        </StatStrip>
        {d.checklist.map((portfolio) => {
          const done = portfolio.criteria.filter((c) => c.has).length;
          return (
            <Section
              key={portfolio.key}
              label={`${t.evidence.sections[portfolio.section as SectionKey]} · ${portfolio.pages} ${t.checklist.pages}`}
              count={done}
              action={
                <Button variant="ghost" size="xs" className="text-brand-foreground rounded-full">
                  <Sparkles />
                  {t.checklist.review}
                </Button>
              }
            >
              {portfolio.criteria.map((criterion) => (
                <Row key={criterion.title} leading={<StatusIcon status={criterion.has ? "done" : "todo"} label={criterion.has ? t.checklist.has : t.checklist.missing} />} title={<span className={criterion.has ? undefined : "text-muted-foreground"}>{criterion.title}</span>} trailing={criterion.has ? null : <Pill tone="warn">{t.checklist.missing}</Pill>} />
              ))}
            </Section>
          );
        })}
      </ViewTab>
      <ViewTab value="exports" className="flex flex-col">
        {t.exports.items.map((item) => (
          <Row
            key={item.key}
            leading={<FileText className="text-muted-foreground size-4" aria-hidden="true" />}
            title={item.title}
            meta={item.note}
            trailing={
              <Button variant="outline" size="xs" className="rounded-full" disabled title={t.exports.soon}>
                {t.exports.generate}
              </Button>
            }
          />
        ))}
      </ViewTab>
    </ViewTabs>
  );
}
