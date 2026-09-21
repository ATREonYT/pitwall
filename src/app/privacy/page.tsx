import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.legal.privacy.title, description: messages.legal.privacy.intro };

export default function Page() {
  return <LegalPage kind="privacy" />;
}
