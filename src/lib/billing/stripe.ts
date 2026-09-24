import { createHmac, timingSafeEqual } from "node:crypto";
import type { Billing, PlanStatus, TeamPlan } from "@/lib/billing/plans";

/**
 * Card payments through Stripe's HTTP API, called with fetch so the product carries no payment
 * SDK. Server only: the secret key never reaches a browser. Every function here fails soft when
 * the keys are missing, and the plan dialog says payment is not switched on yet.
 */

export interface StripeConfig {
  secretKey: string;
  webhookSecret: string;
  prices: Record<Billing, string>;
}

export function stripeConfig(): StripeConfig | null {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const monthly = process.env.STRIPE_PRICE_MONTHLY;
  const yearly = process.env.STRIPE_PRICE_YEARLY;
  if (!secretKey || !webhookSecret || !monthly || !yearly) return null;
  return { secretKey, webhookSecret, prices: { monthly, yearly } };
}

/** Stripe's form encoding, nested keys included: `line_items[0][price]=…`. */
export function formEncode(value: Record<string, unknown>, prefix = ""): string {
  const parts: string[] = [];
  for (const [key, item] of Object.entries(value)) {
    if (item === undefined || item === null) continue;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (typeof item === "object") {
      const nested = Array.isArray(item) ? Object.fromEntries(item.map((entry, index) => [String(index), entry])) : (item as Record<string, unknown>);
      const encoded = formEncode(nested, name);
      if (encoded) parts.push(encoded);
    } else {
      parts.push(`${encodeURIComponent(name)}=${encodeURIComponent(String(item))}`);
    }
  }
  return parts.join("&");
}

export async function stripe<T>(config: StripeConfig, method: "GET" | "POST", path: string, body?: Record<string, unknown>): Promise<T> {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { authorization: `Bearer ${config.secretKey}`, "content-type": "application/x-www-form-urlencoded" },
    body: body ? formEncode(body) : undefined,
    cache: "no-store",
  });
  const json = (await response.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!response.ok) throw new Error(`stripe ${path}: ${response.status} ${json.error?.message ?? ""}`.trim());
  return json;
}

/** How far a signed event's timestamp may be from now before it is refused as a replay. */
const TOLERANCE_S = 300;

/**
 * Checks the `Stripe-Signature` header against the raw body: the signature is an HMAC-SHA256 of
 * "timestamp.body" with the endpoint's secret, compared in constant time.
 */
export function verifyWebhook(rawBody: string, header: string | null, secret: string, now = Date.now()): boolean {
  if (!header) return false;
  const fields = header.split(",").map((part) => part.split("=") as [string, string]);
  const timestamp = Number(fields.find(([key]) => key === "t")?.[1]);
  const signatures = fields.filter(([key]) => key === "v1").map(([, value]) => value);
  if (!Number.isFinite(timestamp) || signatures.length === 0) return false;
  if (Math.abs(now / 1000 - timestamp) > TOLERANCE_S) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest();
  return signatures.some((signature) => {
    const given = Buffer.from(signature, "hex");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

/** The subscription fields a plan is made from. */
export interface StripeSubscription {
  id: string;
  status: string;
  customer: string;
  metadata?: Record<string, string>;
  current_period_end?: number;
  cancel_at_period_end?: boolean;
  items?: { data?: { current_period_end?: number }[] };
}

/** A subscription in the plan's terms: Pro while it is being paid for, Free once it has ended. */
export function planFromSubscription(subscription: Pick<StripeSubscription, "status" | "current_period_end" | "items">): Omit<TeamPlan, "via"> {
  const status: PlanStatus =
    subscription.status === "active" || subscription.status === "trialing"
      ? "active"
      : subscription.status === "past_due" || subscription.status === "unpaid"
        ? "past_due"
        : subscription.status === "canceled" || subscription.status === "incomplete_expired"
          ? "canceled"
          : "none";
  // Newer API versions keep the period on the subscription's items rather than on the subscription.
  const end = subscription.current_period_end ?? subscription.items?.data?.[0]?.current_period_end;
  const renews = typeof end === "number" ? new Date(end * 1000).toISOString().slice(0, 10) : null;
  return { key: status === "active" || status === "past_due" ? "pro" : "free", status, renews };
}
