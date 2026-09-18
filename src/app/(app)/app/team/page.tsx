import type { Metadata } from "next";
import { TeamScreen } from "@/components/team/team-screen";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.team.title };

/** Example content until this screen's ticket lands (SPEC §12). */
export default function Page() {
  return <TeamScreen />;
}
