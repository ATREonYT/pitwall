"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Different formats of the same things, side by side in one control: the calendar, the timeline
 * and the board all show the season's work, so they are views of one tab rather than three tabs.
 * Each is a toggle button, so it needs no arrow-key handling to be usable from the keyboard.
 */
export function ViewSwitch<T extends string>({ label, value, options, onChange, className }: { label: string; value: T; options: { value: T; label: string; icon?: LucideIcon }[]; onChange: (next: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("bg-accent/60 inline-flex w-fit max-w-full overflow-x-auto rounded-lg p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)}>
      {options.map((option) => {
        const Icon = option.icon;
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.value)}
            className={cn("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[0.8125rem] font-medium whitespace-nowrap transition-colors", on ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
          >
            {/* On a narrow phone the words alone fit where the marks would push the last one off. */}
            {Icon ? <Icon className="xs:block hidden size-3.5" aria-hidden="true" /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
