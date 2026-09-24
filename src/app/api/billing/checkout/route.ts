import { NextResponse } from "next/server";
import { z } from "zod";
import { canBuy, isPro } from "@/lib/billing/plans";
import { stripe, stripeConfig } from "@/lib/billing/stripe";
import { getAdminDb, withUser } from "@/lib/db/client";
import { loadBillingIds, loadTeamPlan } from "@/lib/db/queries/billing";
import { siteUrl } from "@/lib/email";
import { getUser } from "@/lib/supabase/server";
import { getActiveTeam } from "@/lib/team";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ billing: z.enum(["monthly", "yearly"]), adult: z.literal(true) });

/**
 * Starts paying for Pro for the active team. Only the teacher on the team may, and only after
 * saying they are an adult who can pay for the school or the team; the card details are taken
 * by the payment provider's own page, never by SubOne.
 */
export async function POST(request: Request) {
  const config = stripeConfig();
  if (!config) return NextResponse.json({ configured: false }, { status: 503 });
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "signed out" }, { status: 401 });
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const active = await getActiveTeam(user.id);
  if (!active) return NextResponse.json({ error: "no team" }, { status: 404 });
  if (!canBuy(active.role)) return NextResponse.json({ error: "not allowed" }, { status: 403 });

  const teamId = active.team.id;
  const plan = await withUser(user.id, (tx) => loadTeamPlan(tx, teamId));
  if (isPro(plan)) return NextResponse.json({ error: "already pro" }, { status: 409 });
  const ids = await loadBillingIds(getAdminDb(), teamId);
  const site = siteUrl(request.headers);

  try {
    const session = await stripe<{ url: string }>(config, "POST", "checkout/sessions", {
      mode: "subscription",
      line_items: [{ price: config.prices[body.data.billing], quantity: 1 }],
      success_url: `${site}/app/team?billing=done`,
      cancel_url: `${site}/app/team?billing=cancelled`,
      client_reference_id: teamId,
      metadata: { team_id: teamId },
      subscription_data: { metadata: { team_id: teamId } },
      ...(ids.customer ? { customer: ids.customer } : { customer_email: user.email }),
      allow_promotion_codes: true,
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("checkout failed", error instanceof Error ? error.message : "");
    return NextResponse.json({ error: "checkout failed" }, { status: 502 });
  }
}
