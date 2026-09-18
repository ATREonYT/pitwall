import type { Metadata } from "next";
import { TodayScreen } from "@/components/today/today-screen";
import { messages } from "@/lib/messages";

export const metadata: Metadata = { title: messages.screens.today.title };

/** Today, computed from the season store. T4 and T5 swap the example seed for the database. */
export default function TodayPage() {
  return <TodayScreen />;
}
