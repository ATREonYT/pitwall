import type { Metadata } from "next";
import { TodayScreen } from "@/components/today/today-screen";
import { messages } from "@/lib/messages";
import { exampleToday } from "@/lib/today/example";

const t = messages.screens.today;

export const metadata: Metadata = { title: t.title };

/** Today. Shows example content until season setup (T4) and the task queries (T5) exist. */
export default function TodayPage() {
  return <TodayScreen data={exampleToday()} />;
}
