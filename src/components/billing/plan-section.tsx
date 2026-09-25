"use client";

import { Button } from "@/components/ui/button";
import { Row, Section } from "@/components/workspace/row";
import { Meter } from "@/components/workspace/stat";
import { Pill } from "@/components/workspace/status";
import { usageOf } from "@/lib/billing/entitlements";
import { canBuy, FREE_LIMITS, isPro, PRO_LIMITS } from "@/lib/billing/plans";
import { useMyRole, usePlan } from "@/lib/billing/store";
import { shortDate } from "@/lib/season/derive";
import { fill, messages } from "@/lib/messages";
import { useSeason } from "@/lib/season/store";
import { usePreviewMode } from "@/lib/workspace-navigation";

const b = messages.billing;

/**
 * The team's plan on the Team screen: which plan it is on, how much of each free allowance it has
 * used, and the way into the Pro dialog. Meters only for what is counted; nothing here is a
 * countdown or a warning, because a free team is not doing anything wrong.
 */
export function PlanSection() {
  const plan = usePlan((state) => state.plan);
  const questions = usePlan((state) => state.questions);
  const setDialog = usePlan((state) => state.setDialog);
  const role = useMyRole();
  const preview = usePreviewMode();
  const season = useSeason((state) => state.season);
  const usage = usageOf(season, questions);
  const pro = isPro(plan);
  const rows = [
    { key: "versions", label: b.usage.versions, used: Math.min(usage.versions, FREE_LIMITS.versions3d), limit: pro ? null : FREE_LIMITS.versions3d },
    { key: "packs", label: b.usage.packs, used: usage.packs, limit: pro ? null : FREE_LIMITS.packs },
    { key: "questions", label: b.usage.questions, used: usage.questions, limit: pro ? PRO_LIMITS.questions : FREE_LIMITS.questions },
  ];
  return (
    <Section
      label={b.section}
      action={<Pill tone={pro ? "brand" : "muted"}>{pro ? b.pro : b.free}</Pill>}
      className="scroll-mt-20"
    >
      <div id="pro" className="flex flex-col gap-1 px-3 pt-2 pb-1">
        <span className="text-sm font-medium">{fill(pro ? b.status.pro : b.status.free, { team: season.team.name })}</span>
        {pro && plan.renews ? (
          <span className="text-muted-foreground text-xs">
            {fill(plan.status === "canceled" ? b.status.ends : b.status.renews, { date: shortDate(new Date(`${plan.renews}T00:00:00Z`)) })}
            {plan.via ? ` · ${b.status.via[plan.via]}` : null}
          </span>
        ) : null}
        {plan.status === "past_due" ? <span className="text-warn text-xs">{b.status.pastDue}</span> : null}
      </div>
      {rows.map((row) => (
        <Row
          key={row.key}
          title={row.label}
          trailing={
            <span className="flex items-center gap-3">
              <span className="num text-muted-foreground text-xs">{row.limit === null ? b.usage.open : fill(b.usage.of, { used: row.used, limit: row.limit })}</span>
              {row.limit === null ? null : <Meter value={row.used} max={row.limit} tone={row.used >= row.limit ? "warn" : "brand"} className="h-1 w-16" />}
            </span>
          }
        />
      ))}
      <div className="flex flex-wrap items-center gap-2 px-3 pt-2 pb-3">
        {/* Students see who manages the plan, never a way to buy it or its price. */}
        {canBuy(role) || preview ? (
          <Button size="sm" variant={canBuy(role) && !pro ? "default" : "outline"} onClick={() => setDialog(true)}>
            {canBuy(role) ? (pro ? b.manage : b.buy) : b.open}
          </Button>
        ) : (
          <span className="text-muted-foreground text-xs text-pretty">{b.student}</span>
        )}
        <span className="text-muted-foreground text-xs text-pretty">{b.yours}</span>
      </div>
    </Section>
  );
}
