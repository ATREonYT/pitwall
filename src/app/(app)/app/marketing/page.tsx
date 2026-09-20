import type { Metadata } from "next";
import { MarketingScreen } from "@/components/marketing/marketing-screen";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.marketing.title };

/** Example content until this screen's ticket lands (SPEC §12). */
export default function Page() {
  return <MarketingScreen />;
}
