import type { Metadata } from "next";
import { StartScreen } from "@/components/start/first-run";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.start.title, description: messages.screens.start.blurb };

/** A new team's first five minutes, from the event date to Today with a teammate in it. */
export default function StartPage() {
  return <StartScreen />;
}
