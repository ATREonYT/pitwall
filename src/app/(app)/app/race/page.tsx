import type { Metadata } from "next";
import { RaceScreen } from "@/components/race/race-screen";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.race.title, description: messages.screens.race.blurb };

/** Example content until the team's own runs are stored (SPEC §12). */
export default function Page() {
  return <RaceScreen />;
}
