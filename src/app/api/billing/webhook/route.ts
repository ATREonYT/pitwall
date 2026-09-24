import { NextResponse } from "next/server";
import { planFromSubscription, stripe, stripeConfig, verifyWebhook, type StripeSubscription } from "@/lib/billing/stripe";
import { getAdminDb } from "@/lib/db/client";
import { recordEvent, savePlan, seenEvent, teamForSubscription } from "@/lib/db/queries/billing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface StripeEvent {
  id: string;
  type: string;
  data: { object: Record<string, unknown> };
}

/**
 * What the payment provider tells us about a team's subscription. Every event is checked against
 * its signature, handled at most once, and turned into the team's plan; nothing else in the
 * product writes a plan.
 */
export async function POST(request: Request) {
  const config = stripeConfig();
  if (!config) return NextResponse.json({ configured: false }, { status: 503 });
  const raw = await request.text();
  if (!verifyWebhook(raw, request.headers.get("stripe-signature"), config.webhookSecret)) return NextResponse.json({ error: "bad signature" }, { status: 400 });
  const event = JSON.parse(raw) as StripeEvent;
  const admin = getAdminDb();
  if (await seenEvent(admin, event.id)) return NextResponse.json({ received: true });

  const object = event.data.object;
  const save = async (subscription: StripeSubscription, fallbackTeam?: string | null) => {
    const teamId = subscription.metadata?.team_id ?? fallbackTeam ?? (await teamForSubscription(admin, subscription.id));
    if (!teamId) return;
    const plan = planFromSubscription(subscription);
    await savePlan(admin, teamId, { ...plan, via: "card" }, { customer: subscription.customer, subscription: subscription.id });
  };

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const subscriptionId = typeof object.subscription === "string" ? object.subscription : null;
        const teamId = ((object.metadata as Record<string, string> | undefined)?.team_id ?? object.client_reference_id) as string | undefined;
        if (subscriptionId) await save(await stripe<StripeSubscription>(config, "GET", `subscriptions/${encodeURIComponent(subscriptionId)}`), teamId);
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await save(object as unknown as StripeSubscription);
        break;
      case "invoice.payment_failed": {
        const subscriptionId = typeof object.subscription === "string" ? object.subscription : null;
        if (subscriptionId) await save(await stripe<StripeSubscription>(config, "GET", `subscriptions/${encodeURIComponent(subscriptionId)}`));
        break;
      }
      default:
        break;
    }
    await recordEvent(admin, event.id, event.type);
    return NextResponse.json({ received: true });
  } catch (error) {
    // Not recorded, so the provider's retry handles it again.
    console.error("webhook failed", event.type, error instanceof Error ? error.message : "");
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
