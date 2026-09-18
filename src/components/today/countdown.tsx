"use client";

import { Counter } from "@/components/motion/counter";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.screens.today.countdown;

function Figure({ label, name, days }: { label: string; name?: string; days: number }) {
  const urgent = days <= 7;
  return (
    <div className="bg-card flex min-w-0 flex-col gap-1 rounded-2xl border px-5 py-4">
      <span className="label-mono text-muted-foreground leading-snug">
        {label}
        {name ? ` · ${name}` : ""}
      </span>
      <span className={cn("num flex items-baseline gap-1.5 leading-none", urgent ? "text-danger" : "text-foreground")}>
        <span className="text-muted-foreground text-base">T−</span>
        <Counter value={days} className="text-4xl font-semibold sm:text-5xl" />
        <span className="text-muted-foreground text-sm">{t.days}</span>
      </span>
    </div>
  );
}

/** Days to the next event and to the digital deadline; red inside a week (SPEC §4.2). */
export function Countdown({ event }: { event: { name: string; daysOut: number; deadlineDaysOut: number } }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Figure label={t.event} name={event.name} days={event.daysOut} />
      <Figure label={t.deadline} days={event.deadlineDaysOut} />
    </div>
  );
}
