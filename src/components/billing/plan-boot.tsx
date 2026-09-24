"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import type { TeamPlan } from "@/lib/billing/plans";
import { usePlan } from "@/lib/billing/store";
import { messages } from "@/lib/messages";
import type { Role } from "@/lib/season/types";

/**
 * Hands the team's plan from the server to the screens: what it pays for, whether payments are
 * switched on, the person's role and the month's questions. Coming back from the payment page it
 * says what happened, plainly.
 */
export function PlanBoot({ plan, billing, role, questions }: { plan: TeamPlan; billing: boolean; role: Role; questions: number }) {
  const load = usePlan((state) => state.load);
  useEffect(() => {
    load({ plan, billing, role, questions });
  }, [load, plan, billing, role, questions]);
  useEffect(() => {
    const url = new URL(window.location.href);
    const returned = url.searchParams.get("billing");
    if (returned !== "done" && returned !== "cancelled") return;
    if (returned === "done") toast.success(messages.billing.returned.done);
    else toast(messages.billing.returned.cancelled);
    url.searchParams.delete("billing");
    window.history.replaceState(null, "", url.toString());
  }, []);
  return null;
}
