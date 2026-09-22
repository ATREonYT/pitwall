import type { Metadata } from "next";
import { Guide } from "@/components/marketing/guide";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.guide.meta.title, description: messages.guide.meta.description };

/** The public season guide, from the same playbook the workspace plans with. */
export default function GuidePage() {
  return <Guide />;
}
