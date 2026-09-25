import type { Metadata } from "next";
import { PitchScreen } from "@/components/pitch/pitch-screen";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.pitch.title };

/** The talk, the judges' questions, the stand and the team's look. */
export default function Page() {
  return <PitchScreen />;
}
