"use client";

import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canBuy, FREE_LIMITS, PRO_LIMITS, type Feature } from "@/lib/billing/plans";
import { useMyRole, usePlan } from "@/lib/billing/store";
import { fill, messages } from "@/lib/messages";
import { usePreviewMode } from "@/lib/workspace-navigation";
import { cn } from "@/lib/utils";

const b = messages.billing;

/** The small "Pro" mark on something a free team can see but not use yet. */
export function ProBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-5 items-center gap-1 rounded-full bg-accent/80 px-2 font-mono text-[0.65625rem] font-medium tracking-wide text-muted-foreground uppercase", className)}>
      <Lock className="size-2.5" aria-hidden="true" />
      {b.locked}
    </span>
  );
}

/**
 * Where a free team meets Pro: in place of the thing, at the moment it is wanted, saying what it
 * is and what the team keeps without it. The team's teacher or mentor gets the way to switch it
 * on. A student is told plainly who manages the plan and sees no button, price or countdown, so
 * nothing on their screen asks them to buy or to persuade an adult to. In the sample workspace
 * the button shows the sample team on Pro instead.
 */
export function ProNote({ feature, className, compact = false }: { feature: Feature; className?: string; compact?: boolean }) {
  const role = useMyRole();
  const preview = usePreviewMode();
  const setDialog = usePlan((state) => state.setDialog);
  const copy = b.gates[feature];
  const body = fill(copy.body, { count: FREE_LIMITS.versions3d, limit: FREE_LIMITS.questions, pro: PRO_LIMITS.questions });
  const adult = canBuy(role);
  return (
    <div className={cn("pro-note bg-accent/45 flex flex-col gap-2 rounded-xl px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4", compact && "py-3", className)} data-feature={feature}>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2 text-sm font-medium">
          <ProBadge />
          {copy.title}
        </span>
        {compact ? null : <span className="text-muted-foreground text-sm text-pretty">{body}</span>}
        {!adult && !preview ? <span className="text-muted-foreground text-xs">{b.student}</span> : null}
      </div>
      {adult || preview ? (
        <Button size="sm" className="shrink-0 self-start sm:self-center" onClick={() => setDialog(true)}>
          {adult ? b.buy : b.preview.show}
        </Button>
      ) : null}
    </div>
  );
}
