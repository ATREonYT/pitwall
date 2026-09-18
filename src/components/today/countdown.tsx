"use client";

import { Counter } from "@/components/motion/counter";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { messages } from "@/lib/messages";

const t = messages.screens.today.countdown;

/** Days to the next event and to the digital deadline as an inline strip; red inside a week (SPEC §4.2). */
export function Countdown({ event }: { event: { name: string; daysOut: number; deadlineDaysOut: number } }) {
  return (
    <StatStrip>
      <Stat label={`${t.event} · ${event.name}`} value={<Counter value={event.daysOut} format={(n) => `T−${n}`} />} unit={t.days} tone={event.daysOut <= 7 ? "danger" : "default"} />
      <Stat label={t.deadline} value={<Counter value={event.deadlineDaysOut} format={(n) => `T−${n}`} />} unit={t.days} tone={event.deadlineDaysOut <= 7 ? "danger" : "default"} />
    </StatStrip>
  );
}
