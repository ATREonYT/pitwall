import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

export type ChipTone = "ok" | "warn" | "danger" | "neutral";

const tones: Record<ChipTone, string> = {
  ok: "bg-ok-dim text-ok",
  warn: "bg-warn-dim text-warn",
  danger: "bg-danger-dim text-danger",
  neutral: "border border-line bg-panel text-muted",
};

export interface ChipProps extends ComponentPropsWithoutRef<"span"> {
  tone?: ChipTone;
}

/** Status chip (DESIGN.md §4): mono 11px uppercase, tinted background. Chips carry text, never colour alone. */
export function Chip({ tone = "neutral", className, ...props }: ChipProps) {
  return <span className={cn("label-mono inline-flex h-6 items-center rounded-sm px-2", tones[tone], className)} {...props} />;
}
