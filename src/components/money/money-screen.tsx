"use client";

import { GripVertical, Receipt } from "lucide-react";
import { Bullet } from "@/components/charts/bullet";
import { Counter } from "@/components/motion/counter";
import { Grow } from "@/components/motion/grow";
import { Segmented } from "@/components/charts/segmented";
import { Button } from "@/components/ui/button";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { DragGhost, useColumnDrag } from "@/components/workspace/drag";
import { Kanban, KanbanColumn } from "@/components/workspace/kanban";
import { Screen, Section, SplitScreen } from "@/components/workspace/row";
import { Meter } from "@/components/workspace/stat";
import { Who } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { fill, messages } from "@/lib/messages";
import { budgetTotals, sponsorTotals } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Sponsor } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const t = messages.screens.money;
type Stage = Sponsor["stage"];
const STAGES: Stage[] = ["prospect", "contacted", "pledged", "received"];
const money = (value: number) => value.toLocaleString("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

/** Money (SPEC §4.5) on the season: the fundraising bar, a sponsor pipeline you can drag, the budget. */
export function MoneyScreen() {
  const season = useSeason((state) => state.season);
  const setSponsorStage = useSeason((state) => state.setSponsorStage);
  const addSponsor = useSeason((state) => state.addSponsor);
  const open = useUi((state) => state.open);
  const { drag, handle } = useColumnDrag<Stage>((id, to) => setSponsorStage(id, to));
  const totals = sponsorTotals(season);
  const budget = budgetTotals(season);
  const target = Math.max(totals.target, totals.raised + totals.pledged, 1);
  const tabs = [
    { value: "sponsors", label: t.tabs.sponsors },
    { value: "budget", label: t.tabs.budget },
  ];
  const dragged = drag ? season.sponsors.find((sponsor) => sponsor.id === drag.id) : undefined;

  function Card({ sponsor, ghost = false }: { sponsor: Sponsor; ghost?: boolean }) {
    const done = sponsor.obligations.filter((obligation) => obligation.done).length;
    return (
      <div
        {...(ghost ? {} : handle(sponsor.id, sponsor.stage))}
        role={ghost ? undefined : "button"}
        tabIndex={ghost ? undefined : 0}
        onClick={ghost ? undefined : () => open({ kind: "sponsor", id: sponsor.id })}
        onKeyDown={ghost ? undefined : (event) => (event.key === "Enter" || event.key === " " ? (event.preventDefault(), open({ kind: "sponsor", id: sponsor.id })) : undefined)}
        className={cn("group bg-panel border-border/50 hover:border-border/90 hover:bg-panel-raised flex cursor-grab items-start gap-2 rounded-xl border px-2.5 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:cursor-grabbing", ghost && "bg-panel-raised shadow-lg", drag?.id === sponsor.id && !ghost && "opacity-30")}
      >
        <span data-grip className="text-muted-foreground/50 mt-0.5 shrink-0 touch-none opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100" aria-hidden="true">
          <GripVertical className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="row-title truncate">{sponsor.name}</div>
          <div className="text-muted-foreground text-[0.6875rem] text-pretty">
            {sponsor.amount ? <span className="num">{money(sponsor.amount)}</span> : null}
            {sponsor.amount && sponsor.inKind ? " · " : null}
            {sponsor.inKind ? (sponsor.inKindValue ? fill(t.sponsors.inKindWorth, { what: sponsor.inKind, amount: money(sponsor.inKindValue) }) : `${t.sponsors.inKind}: ${sponsor.inKind}`) : null}
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <Segmented done={done} total={sponsor.obligations.length} tone="ok" className="w-16" label={t.sponsors.obligations} />
            <span className="num text-muted-foreground text-[0.625rem]">
              {done}/{sponsor.obligations.length}
            </span>
          </div>
        </div>
        <Who name={sponsor.contact} />
      </div>
    );
  }

  return (
    <ViewTabs
      area="enterprise"
      title={t.title}
      subtitle={t.blurb}
      tabs={tabs}
      defaultValue="sponsors"
      actions={
        <QuickDialog
          trigger={
            <Button size="sm">{t.sponsors.add}</Button>
          }
          title={t.sponsors.addDialog.title}
          description={t.sponsors.addDialog.body}
          fields={[
            { key: "name", label: t.sponsors.addDialog.name, required: true },
            { key: "contact", label: t.sponsors.addDialog.contact },
            { key: "stage", label: t.sponsors.addDialog.stage, type: "select", options: STAGES.map((stage) => ({ value: stage, label: t.sponsors.stages[stage] })) },
            { key: "amount", label: t.sponsors.addDialog.amount, type: "number", initial: "0" },
            { key: "inKind", label: t.sponsors.addDialog.inKind },
            { key: "inKindValue", label: t.sponsors.addDialog.inKindValue, type: "number" },
          ]}
          submit={t.sponsors.addDialog.submit}
          onSubmit={(values) => {
            const worth = values.inKindValue?.trim() ? Number(values.inKindValue) : null;
            if (worth !== null && (!Number.isFinite(worth) || worth < 0)) return t.sponsors.addDialog.invalid;
            addSponsor({ name: values.name!.trim(), contact: values.contact?.trim() ?? "", stage: values.stage as Stage, amount: Math.max(0, Number(values.amount) || 0), inKind: values.inKind?.trim() ?? "", inKindValue: worth });
          }}
          success={(values) => fill(t.sponsors.addDialog.added, { name: values.name!.trim() })}
        />
      }
    >
      <ViewTab value="sponsors">
       <Screen>
        <div className="flex flex-col gap-2.5 px-1">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <Counter value={totals.raised} format={money} className="metric-xl text-ok" />
            <span className="num text-muted-foreground text-xs">
              {t.sponsors.received} · <span className="text-foreground">{money(totals.pledged)}</span> {t.sponsors.pledged} · <span className="text-foreground">{money(totals.target)}</span> {t.sponsors.targetWord}
              {totals.inKind > 0 ? <> · {fill(t.sponsors.inKindTotal, { amount: money(totals.inKind) })}</> : null}
            </span>
            <span className="num text-muted-foreground ml-auto text-xs">{fill(t.sponsors.percent, { percent: Math.round((totals.raised / totals.target) * 100) })}</span>
          </div>
          <div className="bg-accent/60 relative flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full" role="img" aria-label={`${money(totals.raised)} ${t.sponsors.received}, ${money(totals.pledged)} ${t.sponsors.pledged}`}>
            <Grow className="bg-ok h-full rounded-l-full" delay={0.05} style={{ width: `${(totals.raised / target) * 100}%` }} />
            <Grow className="bg-brand/70 hatch h-full" delay={0.22} style={{ width: `${(totals.pledged / target) * 100}%` }} />
            <span className="bg-foreground absolute top-[-3px] bottom-[-3px] w-px" style={{ left: `${(totals.target / target) * 100}%` }} aria-hidden="true" />
          </div>
        </div>
        <div className="flex h-6 items-center gap-2 px-1">
          <span className="section-title">{t.sponsors.pipeline}</span>
          <span className="label-mono text-muted-foreground/50 ml-auto hidden md:inline">{t.sponsors.drag}</span>
        </div>
        <Kanban>
          {STAGES.map((stage) => {
            const sponsors = season.sponsors.filter((sponsor) => sponsor.stage === stage);
            const sum = sponsors.reduce((total, sponsor) => total + sponsor.amount, 0);
            return (
              <KanbanColumn key={stage} column={stage} label={t.sponsors.stages[stage]} count={sponsors.length} meta={sum ? money(sum) : undefined} tone={stage === "received" ? "ok" : stage === "pledged" ? "brand" : "muted"} over={drag?.over === stage && drag.from !== stage}>
                {sponsors.length === 0 ? <p className="text-muted-foreground/60 px-1 py-2 text-xs">{messages.workspace.none}</p> : null}
                {sponsors.map((sponsor) => (
                  <Card key={sponsor.id} sponsor={sponsor} />
                ))}
              </KanbanColumn>
            );
          })}
        </Kanban>
        <DragGhost drag={drag}>{dragged ? <Card sponsor={dragged} ghost /> : null}</DragGhost>
       </Screen>
      </ViewTab>
      <ViewTab value="budget">
        <SplitScreen
          main={
            <Section label={t.budget.lines} count={season.budget.length} flush>
              <Bullet
                rows={season.budget.map((line) => ({
                  label: t.budget.categories[line.key as keyof typeof t.budget.categories],
                  note: line.actual > line.planned ? fill(t.budget.over, { amount: money(line.actual - line.planned) }) : fill(t.budget.left, { amount: money(line.planned - line.actual) }),
                  plan: line.planned,
                  actual: line.actual,
                }))}
                planLabel={t.budget.columns.planned}
                actualLabel={t.budget.columns.actual}
                totalLabel={t.budget.total}
                color="var(--brand)"
                format={money}
              />
            </Section>
          }
          rail={
            <>
              <div className="bg-panel border-border/50 flex flex-col gap-4 rounded-xl border px-4 py-4">
                <div className="flex flex-col gap-1.5">
                  <span className="col-head">{t.budget.headline}</span>
                  <Counter value={budget.actual} format={money} className="metric-xl" />
                  <span className="num text-muted-foreground text-xs">{fill(t.budget.spent, { actual: money(budget.actual), planned: money(budget.planned) })}</span>
                </div>
                <Meter value={budget.actual} max={Math.max(budget.planned, 1)} tone={budget.actual > budget.planned ? "danger" : "brand"} className="h-1.5" />
                <div className="flex items-end justify-between gap-3">
                  <div className="flex flex-col gap-1.5">
                    <span className="col-head">{t.budget.columns.planned}</span>
                    <span className="metric-sm text-muted-foreground">{money(budget.planned)}</span>
                  </div>
                  <div className="flex flex-col gap-1.5 text-right">
                    <span className="col-head">{t.budget.remaining}</span>
                    <span className={cn("metric-sm", budget.planned - budget.actual >= 0 ? "text-ok" : "text-danger")}>{money(budget.planned - budget.actual)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-panel border-border/50 flex flex-col gap-3 rounded-xl border px-4 py-4">
                <span className="col-head">{t.budget.fromSponsors}</span>
                <div className="flex items-baseline gap-2">
                  <span className="metric-sm text-ok">{money(totals.raised)}</span>
                  <span className="num text-muted-foreground text-xs">/ {money(budget.planned)}</span>
                  <span className="num text-muted-foreground ml-auto text-xs">{fill(t.sponsors.percent, { percent: Math.round((totals.raised / Math.max(budget.planned, 1)) * 100) })}</span>
                </div>
                <Meter value={totals.raised} max={Math.max(budget.planned, 1)} tone="ok" className="h-1.5" />
              </div>

              <AddReceipt />
            </>
          }
        />
      </ViewTab>
    </ViewTabs>
  );
}

/** A receipt on its budget line, filed with the enterprise evidence at the same time. */
function AddReceipt() {
  const season = useSeason((state) => state.season);
  const addReceipt = useSeason((state) => state.addReceipt);
  const r = t.receiptDialog;
  return (
    <QuickDialog
      trigger={
        <Button variant="outline" size="sm" className="self-start">
          <Receipt />
          {t.budget.receipt}
        </Button>
      }
      title={r.title}
      description={r.description}
      fields={[
        { key: "what", label: r.what, placeholder: r.whatPlaceholder, required: true },
        { key: "amount", label: r.amount, type: "number", required: true },
        { key: "category", label: r.category, type: "select", options: season.budget.map((line) => ({ value: line.key, label: t.budget.categories[line.key as keyof typeof t.budget.categories] ?? line.key })), initial: "materials" },
      ]}
      submit={r.submit}
      onSubmit={(values) => {
        const amount = Number(values.amount?.replace(",", ".").replace(/[£$€\s]/g, ""));
        if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000) return r.invalid;
        addReceipt({ what: values.what!.trim(), amount: Math.round(amount * 100) / 100, category: values.category! });
      }}
      success={(values) => fill(r.saved, { what: values.what!.trim() })}
    />
  );
}
