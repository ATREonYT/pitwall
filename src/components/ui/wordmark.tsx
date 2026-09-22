import Link from "next/link";
import { cn } from "@/lib/utils";
import { messages } from "@/lib/messages";

/**
 * The pit board on its pole: the product mark, on a 32-unit grid, drawn in currentColor.
 * `simple` drops to one slot for sizes under 20 px. Source files live in `public/brand`.
 */
const MARK = "M4 2H28V20H10V30H4Z M14 6H24V10H14Z M14 12H21V16H14Z";
const MARK_SIMPLE = "M4 2H28V20H10V30H4Z M14 8H24V14H14Z";

export function Mark({ className, simple = false }: { className?: string; simple?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor" fillRule="evenodd" className={cn("size-8 shrink-0", className)}>
      <path d={simple ? MARK_SIMPLE : MARK} />
    </svg>
  );
}

export interface WordmarkProps {
  href?: string;
  /** Show only the mark; the name stays available to screen readers. */
  compact?: boolean;
  className?: string;
}

/** Primary lockup: yellow mark, the name in condensed extrabold, mark height matched to the cap height. */
export function Wordmark({ href = "/app/today", compact = false, className }: WordmarkProps) {
  return (
    <Link href={href} className={cn("text-foreground inline-flex shrink-0 items-center gap-2 whitespace-nowrap", className)}>
      <Mark className="text-brand size-[1.125rem]" />
      <span className={cn("text-[1.0625rem] leading-none font-bold tracking-[0.14em] uppercase", compact && "sr-only")}>
        {messages.app.name}
      </span>
    </Link>
  );
}
