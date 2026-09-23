import Link from "next/link";
import { cn } from "@/lib/utils";
import { MARK, splitName } from "@/lib/brand";
import { messages } from "@/lib/messages";

/** The product mark (see `@/lib/brand`), drawn in currentColor. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor" fillRule="evenodd" className={cn("size-8 shrink-0", className)}>
      <path d={MARK} />
    </svg>
  );
}

/** The name with its weight split, SUB heavy and ONE light, so it reads as two words without a gap. */
export function Name({ className }: { className?: string }) {
  const [sub, one] = splitName(messages.app.name);
  return (
    <span className={className}>
      <span className="font-extrabold">{sub}</span>
      <span className="font-normal">{one}</span>
    </span>
  );
}


export interface WordmarkProps {
  href?: string;
  /** Show only the mark; the name stays available to screen readers. */
  compact?: boolean;
  className?: string;
}

/** Primary lockup: the mark, then the name in tracked capitals with its weight split, the mark matched to the cap height. */
export function Wordmark({ href = "/app/today", compact = false, className }: WordmarkProps) {
  return (
    <Link href={href} aria-label={compact ? messages.app.name : undefined} className={cn("text-foreground inline-flex shrink-0 items-center gap-2 whitespace-nowrap", className)}>
      <Mark className="text-brand size-[1.125rem]" />
      <Name className={cn("text-[1.0625rem] leading-none tracking-[0.14em] uppercase", compact && "sr-only")} />
    </Link>
  );
}
