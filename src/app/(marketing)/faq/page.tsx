import type { Metadata } from "next";
import { Faq } from "@/components/marketing/faq";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.site.faq.meta.title, description: messages.site.faq.meta.description };

/** The questions teams ask, moved off the front page. */
export default function FaqPage() {
  return <Faq />;
}
