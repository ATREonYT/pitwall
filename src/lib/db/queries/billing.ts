import { sql } from "drizzle-orm";
import type { Db, Tx } from "@/lib/db/client";
import { FREE_PLAN, type TeamPlan } from "@/lib/billing/plans";

type Runner = Pick<Tx, "execute"> | Pick<Db, "execute">;

function list(result: unknown): Record<string, unknown>[] {
  return [...(result as Iterable<Record<string, unknown>>)];
}

/** The team's plan as its members see it; a team that never paid is on Free. */
export async function loadTeamPlan(tx: Runner, teamId: string): Promise<TeamPlan> {
  const [row] = list(await tx.execute(sql`select plan, status, via, renews_at from public.team_plans where team_id = ${teamId}::uuid`));
  if (!row) return FREE_PLAN;
  return {
    key: row.plan === "pro" ? "pro" : "free",
    status: (row.status as TeamPlan["status"]) ?? "none",
    via: (row.via as TeamPlan["via"]) ?? null,
    renews: row.renews_at ? new Date(String(row.renews_at)).toISOString().slice(0, 10) : null,
  };
}

export interface BillingIds {
  customer: string | null;
  subscription: string | null;
}

/** The payment provider's ids for the team. Service role only. */
export async function loadBillingIds(admin: Runner, teamId: string): Promise<BillingIds> {
  const [row] = list(await admin.execute(sql`select stripe_customer_id, stripe_subscription_id from public.team_plans where team_id = ${teamId}::uuid`));
  return { customer: (row?.stripe_customer_id as string | null) ?? null, subscription: (row?.stripe_subscription_id as string | null) ?? null };
}

/** The team a subscription pays for, when the event about it does not say. */
export async function teamForSubscription(admin: Runner, subscriptionId: string): Promise<string | null> {
  const [row] = list(await admin.execute(sql`select team_id from public.team_plans where stripe_subscription_id = ${subscriptionId}`));
  return row ? String(row.team_id) : null;
}

/** Writes the team's plan. Only the payment webhook calls this, with the service role. */
export async function savePlan(admin: Runner, teamId: string, plan: TeamPlan, ids: Partial<BillingIds> = {}): Promise<void> {
  await admin.execute(sql`
    insert into public.team_plans (team_id, plan, status, via, renews_at, stripe_customer_id, stripe_subscription_id, updated_at)
    values (${teamId}::uuid, ${plan.key}, ${plan.status}, ${plan.via}, ${plan.renews}, ${ids.customer ?? null}, ${ids.subscription ?? null}, now())
    on conflict (team_id) do update set
      plan = excluded.plan,
      status = excluded.status,
      via = coalesce(excluded.via, public.team_plans.via),
      renews_at = excluded.renews_at,
      stripe_customer_id = coalesce(excluded.stripe_customer_id, public.team_plans.stripe_customer_id),
      stripe_subscription_id = coalesce(excluded.stripe_subscription_id, public.team_plans.stripe_subscription_id),
      updated_at = now()`);
}

/** Whether a payment event was handled before. */
export async function seenEvent(admin: Runner, id: string): Promise<boolean> {
  return list(await admin.execute(sql`select 1 from public.billing_events where id = ${id}`)).length > 0;
}

export async function recordEvent(admin: Runner, id: string, type: string): Promise<void> {
  await admin.execute(sql`insert into public.billing_events (id, type) values (${id}, ${type}) on conflict (id) do nothing`);
}

export interface InvoiceRequest {
  teamId: string | null;
  userId: string;
  school: string;
  email: string;
  teams: number;
  note: string;
}

/** A school's request to pay by invoice, written as the person asking. */
export async function saveInvoiceRequest(tx: Runner, input: InvoiceRequest): Promise<void> {
  await tx.execute(sql`
    insert into public.invoice_requests (team_id, requested_by, school, email, teams, note)
    values (${input.teamId}::uuid, ${input.userId}::uuid, ${input.school}, ${input.email}, ${input.teams}, ${input.note})`);
}

/** Race engineer questions the team asked this calendar month. */
export async function questionsThisMonth(tx: Runner, teamId: string): Promise<number> {
  const [row] = list(await tx.execute(sql`select count(*)::int as count from public.ai_log where team_id = ${teamId}::uuid and created_at >= date_trunc('month', now())`));
  return Number(row?.count ?? 0);
}

export interface AiLogEntry {
  teamId: string;
  userId: string;
  feature: string;
  model: string;
  promptSummary: string;
  inputHash: string;
  outputText: string;
  tokensIn: number;
  tokensOut: number;
}

/** One line of the AI log (SPEC §9.4), written as the person who asked. */
export async function logAi(tx: Runner, entry: AiLogEntry): Promise<void> {
  await tx.execute(sql`
    insert into public.ai_log (team_id, user_id, feature, model, prompt_summary, input_hash, output_text, tokens_in, tokens_out)
    values (${entry.teamId}::uuid, ${entry.userId}::uuid, ${entry.feature}, ${entry.model}, ${entry.promptSummary.slice(0, 300)}, ${entry.inputHash}, ${entry.outputText}, ${entry.tokensIn}, ${entry.tokensOut})`);
}
