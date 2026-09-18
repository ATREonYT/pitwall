import type { Metadata } from "next";
import { PortfolioScreen } from "@/components/portfolio/portfolio-screen";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.portfolio.title };

/** Example content until this screen's ticket lands (SPEC §12). */
export default function Page() {
  return <PortfolioScreen />;
}
