import Link from "next/link";
import { cn } from "@/lib/cn";
import { messages } from "@/lib/messages";

/** Chequered flag, 22×14, drawn as rects so it is a pattern rather than a gradient. */
export function Flag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 22 14" width={22} height={14} aria-hidden="true" fill="currentColor" className={className}>
      <rect x="0" y="0" width="5.5" height="7" />
      <rect x="11" y="0" width="5.5" height="7" />
      <rect x="5.5" y="7" width="5.5" height="7" />
      <rect x="16.5" y="7" width="5.5" height="7" />
    </svg>
  );
}

export interface WordmarkProps {
  href?: string;
  /** Show only the flag; the name stays available to screen readers. */
  compact?: boolean;
  className?: string;
}

export function Wordmark({ href = "/app/today", compact = false, className }: WordmarkProps) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 text-ink", className)}>
      <Flag className="shrink-0" />
      <span className={cn("font-display text-22 font-extrabold uppercase leading-none tracking-button", compact && "sr-only")}>
        {messages.app.name}
      </span>
    </Link>
  );
}
