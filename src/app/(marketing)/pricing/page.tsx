import type { Metadata } from "next";
import { Pricing } from "@/components/marketing/pricing";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.pricing.title, description: messages.pricing.description };

/** What SubOne costs: Free for the whole season, Pro for when it counts. */
export default function PricingPage() {
  return <Pricing />;
}
