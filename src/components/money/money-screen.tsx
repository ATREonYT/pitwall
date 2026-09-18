import { Plus, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kanban, KanbanColumn } from "@/components/workspace/kanban";
import { Row } from "@/components/workspace/row";
import { Who } from "@/components/workspace/status";
import { Meter, Stat, StatStrip } from "@/components/workspace/stat";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.screens.money;
const d = messages.demo.money;
const STAGES = ["prospect", "contacted", "pledged", "received"] as const;
const money = (value: number) => value.toLocaleString("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

/** Money (SPEC §4.5): Sponsors kanban with obligations, Budget planned versus actual. Example data until T21. */
export function MoneyScreen() {
  const raised = d.sponsors.filter((s) => s.stage === "received").reduce((sum, s) => sum + s.amount, 0);
  const pledged = d.sponsors.filter((s) => s.stage === "pledged").reduce((sum, s) => sum + s.amount, 0);
  const planned = d.budget.reduce((sum, line) => sum + line.planned, 0);
  const actual = d.budget.reduce((sum, line) => sum + line.actual, 0);
  const tabs = [
    { value: "sponsors", label: t.tabs.sponsors },
    { value: "budget", label: t.tabs.budget },
  ];
  return (
    <ViewTabs title={t.title} tabs={tabs} defaultValue="sponsors" actions={<Button size="sm" className="rounded-full">
            <Plus />
            {t.sponsors.add}
          </Button>}>
      <ViewTab value="sponsors" className="flex flex-col">
        <StatStrip>
          <Stat label={t.sponsors.raised} value={money(raised)} tone="ok">
            <Meter value={raised} max={d.target} tone="ok" className="mt-2" />
          </Stat>
          <Stat label={t.sponsors.stages.pledged} value={money(pledged)} />
          <Stat label={t.sponsors.target} value={money(d.target)} />
        </StatStrip>
        <Kanban>
          {STAGES.map((stage) => {
            const sponsors = d.sponsors.filter((s) => s.stage === stage);
            return (
              <KanbanColumn key={stage} label={t.sponsors.stages[stage]} count={sponsors.length} tone={stage === "received" ? "ok" : stage === "pledged" ? "brand" : "muted"}>
                {sponsors.map((sponsor) => (
                  <Row
                    key={sponsor.id}
                    size="tall"
                    className="px-4 md:px-4"
                    title={sponsor.name}
                    meta={sponsor.amount ? money(sponsor.amount) : `${t.sponsors.inKind}: ${sponsor.inKind}`}
                    trailing={
                      <>
                        <span className="num text-muted-foreground text-xs">
                          {sponsor.done}/{sponsor.total} {t.sponsors.obligations}
                        </span>
                        <Who name={sponsor.contact} />
                      </>
                    }
                  />
                ))}
              </KanbanColumn>
            );
          })}
        </Kanban>
      </ViewTab>
      <ViewTab value="budget" className="flex flex-col">
        <StatStrip>
          <Stat label={t.budget.columns.planned} value={money(planned)} />
          <Stat label={t.budget.columns.actual} value={money(actual)} tone="brand" />
          <Stat label={t.budget.variance} value={money(planned - actual)} tone={planned - actual >= 0 ? "ok" : "danger"} />
        </StatStrip>
        <div className="text-muted-foreground row-hairline grid grid-cols-[1fr_5rem_5rem_5rem] gap-3 px-4 py-2 md:px-6">
          {(["category", "planned", "actual", "variance"] as const).map((column) => (
            <span key={column} className={cn("label-mono", column !== "category" && "text-right")}>
              {t.budget.columns[column]}
            </span>
          ))}
        </div>
        {d.budget.map((line) => {
          const variance = line.planned - line.actual;
          return (
            <div key={line.key} className="row-hairline hover:bg-accent/40 grid grid-cols-[1fr_5rem_5rem_5rem] items-center gap-3 px-4 py-2.5 text-[13.5px] md:px-6">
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
        <div className="flex items-center justify-between px-4 py-3 md:px-6">
          <span className="text-muted-foreground text-xs">
            {t.budget.total}: {money(actual)} / {money(planned)}
          </span>
          <Button variant="outline" size="sm" className="rounded-full">
            <Receipt />
            {t.budget.receipt}
          </Button>
        </div>
      </ViewTab>
    </ViewTabs>
  );
}
