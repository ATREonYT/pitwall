import type { Metadata } from "next";
import { ShareScreen } from "@/components/share/share-screen";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.share.title, description: messages.screens.share.blurb };

/** What the team shows outside itself: its page, a review link, and things to send. */
export default function SharePage() {
  return <ShareScreen />;
}
