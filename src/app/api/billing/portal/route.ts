import { NextResponse } from "next/server";
import { canBuy } from "@/lib/billing/plans";
import { stripe, stripeConfig } from "@/lib/billing/stripe";
import { getAdminDb } from "@/lib/db/client";
import { loadBillingIds } from "@/lib/db/queries/billing";
import { siteUrl } from "@/lib/email";
import { getUser } from "@/lib/supabase/server";
import { getActiveTeam } from "@/lib/team";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The payment provider's page for changing the card, getting receipts or cancelling. The teacher only. */
export async function POST(request: Request) {
  const config = stripeConfig();
  if (!config) return NextResponse.json({ configured: false }, { status: 503 });
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "signed out" }, { status: 401 });
  const active = await getActiveTeam(user.id);
  if (!active) return NextResponse.json({ error: "no team" }, { status: 404 });
  if (!canBuy(active.role)) return NextResponse.json({ error: "not allowed" }, { status: 403 });
  const { customer } = await loadBillingIds(getAdminDb(), active.team.id);
  if (!customer) return NextResponse.json({ error: "no subscription" }, { status: 409 });
  try {
    const session = await stripe<{ url: string }>(config, "POST", "billing_portal/sessions", { customer, return_url: `${siteUrl(request.headers)}/app/team` });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("portal failed", error instanceof Error ? error.message : "");
    return NextResponse.json({ error: "portal failed" }, { status: 502 });
  }
}
