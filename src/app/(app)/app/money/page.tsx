import type { Metadata } from "next";
import { MoneyScreen } from "@/components/money/money-screen";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.money.title };

/** Example content until this screen's ticket lands (SPEC §12). */
export default function Page() {
  return <MoneyScreen />;
}
