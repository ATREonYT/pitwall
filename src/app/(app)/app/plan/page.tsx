import type { Metadata } from "next";
import { PlanScreen } from "@/components/plan/plan-screen";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.plan.title };

/** Example content until this screen's ticket lands (SPEC §12). */
export default function Page() {
  return <PlanScreen />;
}
