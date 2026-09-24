// @vitest-environment node
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { formEncode, planFromSubscription, verifyWebhook } from "@/lib/billing/stripe";

describe("talking to the payment provider", () => {
  it("encodes nested fields the way its API reads them", () => {
    expect(formEncode({ mode: "subscription", line_items: [{ price: "price_1", quantity: 1 }], metadata: { team_id: "t 1" }, skipped: undefined })).toBe(
      "mode=subscription&line_items%5B0%5D%5Bprice%5D=price_1&line_items%5B0%5D%5Bquantity%5D=1&metadata%5Bteam_id%5D=t%201",
    );
  });

  it("accepts a correctly signed event and refuses a forged, altered or replayed one", () => {
    const secret = "whsec_test";
    const body = JSON.stringify({ id: "evt_1", type: "customer.subscription.updated" });
    const now = 1_790_000_000_000;
    const t = Math.floor(now / 1000);
    const sign = (payload: string, at = t, key = secret) => `t=${at},v1=${createHmac("sha256", key).update(`${at}.${payload}`).digest("hex")}`;
    expect(verifyWebhook(body, sign(body), secret, now)).toBe(true);
    expect(verifyWebhook(body, sign(body, t, "whsec_other"), secret, now)).toBe(false);
    expect(verifyWebhook(`${body} `, sign(body), secret, now)).toBe(false);
    expect(verifyWebhook(body, sign(body, t - 600), secret, now)).toBe(false);
    expect(verifyWebhook(body, null, secret, now)).toBe(false);
    expect(verifyWebhook(body, "t=abc,v1=zz", secret, now)).toBe(false);
  });

  it("keeps Pro while a subscription is paid or being chased, and ends it when the subscription ends", () => {
    const end = Date.UTC(2027, 8, 24) / 1000;
    expect(planFromSubscription({ status: "active", current_period_end: end })).toEqual({ key: "pro", status: "active", renews: "2027-09-24" });
    expect(planFromSubscription({ status: "trialing", items: { data: [{ current_period_end: end }] } })).toMatchObject({ key: "pro", renews: "2027-09-24" });
    expect(planFromSubscription({ status: "past_due" })).toMatchObject({ key: "pro", status: "past_due" });
    expect(planFromSubscription({ status: "canceled" })).toMatchObject({ key: "free", status: "canceled" });
    expect(planFromSubscription({ status: "incomplete" })).toMatchObject({ key: "free", status: "none" });
  });
});
