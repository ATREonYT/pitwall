"use client";

import { Plus, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kanban, KanbanColumn } from "@/components/workspace/kanban";
import { Row } from "@/components/workspace/row";
import { Meter, Stat, StatStrip } from "@/components/workspace/stat";
import { Who } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { messages } from "@/lib/messages";
import { budgetTotals, sponsorTotals } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const t = messages.screens.money;
const STAGES = ["prospect", "contacted", "pledged", "received"] as const;
const money = (value: number) => value.toLocaleString("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

/** Money (SPEC §4.5) on the season: sponsors with obligations, the budget. */
export function MoneyScreen() {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const totals = sponsorTotals(season);
  const budget = budgetTotals(season);
  const tabs = [
    { value: "sponsors", label: t.tabs.sponsors },
    { value: "budget", label: t.tabs.budget },
  ];
  return (
    <ViewTabs
      title={t.title}
      tabs={tabs}
      defaultValue="sponsors"
      actions={
        <Button size="sm" className="rounded-full">
          <Plus />
          {t.sponsors.add}
        </Button>
      }
    >
      <ViewTab value="sponsors" className="flex flex-col">
        <StatStrip>
          <Stat label={t.sponsors.raised} value={money(totals.raised)} tone="ok">
            <Meter value={totals.raised} max={totals.target} tone="ok" className="mt-2" />
          </Stat>
          <Stat label={t.sponsors.stages.pledged} value={money(totals.pledged)} />
          <Stat label={t.sponsors.target} value={money(totals.target)} />
        </StatStrip>
        <Kanban>
          {STAGES.map((stage) => {
            const sponsors = season.sponsors.filter((sponsor) => sponsor.stage === stage);
            return (
              <KanbanColumn key={stage} label={t.sponsors.stages[stage]} count={sponsors.length} tone={stage === "received" ? "ok" : stage === "pledged" ? "brand" : "muted"}>
                {sponsors.map((sponsor) => {
                  const done = sponsor.obligations.filter((obligation) => obligation.done).length;
                  return (
                    <Row
                      key={sponsor.id}
                      size="tall"
                      className="px-3 md:px-3"
                      title={sponsor.name}
                      meta={sponsor.amount ? money(sponsor.amount) : `${t.sponsors.inKind}: ${sponsor.inKind}`}
                      trailing={
                        <>
                          <span className="num text-muted-foreground text-xs">{done}/{sponsor.obligations.length}</span>
                          <Who name={sponsor.contact} />
                        </>
                      }
                      onClick={() => open({ kind: "sponsor", id: sponsor.id })}
                    />
                  );
                })}
              </KanbanColumn>
            );
          })}
        </Kanban>
      </ViewTab>
      <ViewTab value="budget" className="flex flex-col">
        <StatStrip>
          <Stat label={t.budget.columns.planned} value={money(budget.planned)} />
          <Stat label={t.budget.columns.actual} value={money(budget.actual)} tone="brand" />
          <Stat label={t.budget.variance} value={money(budget.planned - budget.actual)} tone={budget.planned - budget.actual >= 0 ? "ok" : "danger"} />
        </StatStrip>
        <div className="text-muted-foreground row-hairline grid grid-cols-[1fr_5rem_5rem_5rem] gap-3 px-4 py-2 md:px-5">
          {(["category", "planned", "actual", "variance"] as const).map((column) => (
            <span key={column} className={cn("label-mono", column !== "category" && "text-right")}>{t.budget.columns[column]}</span>
          ))}
        </div>
        {season.budget.map((line) => {
          const variance = line.planned - line.actual;
          return (
            <div key={line.key} className="row-hairline grid grid-cols-[1fr_5rem_5rem_5rem] items-center gap-3 px-4 py-2.5 text-[13px] md:px-5">
              <span className="flex flex-col">
                <span className="font-medium">{t.budget.categories[line.key as keyof typeof t.budget.categories]}</span>
                <Meter value={line.actual} max={line.planned} tone={line.actual > line.planned ? "danger" : "brand"} className="mt-1.5 max-w-40" />
              </span>
              <span className="num text-muted-foreground text-right">{money(line.planned)}</span>
              <span className="num text-right">{money(line.actual)}</span>
              <span className={cn("num text-right", variance < 0 ? "text-danger" : "text-ok")}>{money(variance)}</span>
            </div>
          );
        })}
        <div className="flex items-center justify-between px-4 py-3 md:px-5">
          <span className="text-muted-foreground text-xs">{t.budget.total}: {money(budget.actual)} / {money(budget.planned)}</span>
          <Button variant="outline" size="sm" className="rounded-full">
            <Receipt />
            {t.budget.receipt}
          </Button>
        </div>
      </ViewTab>
    </ViewTabs>
  );
}
