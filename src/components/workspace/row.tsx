import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A titled block of content. The panel and the whitespace around it do the separating, so nothing
 * inside needs a dividing line.
 */
export function Section({ label, count, action, children, className, flush = false }: { label?: string; count?: number; action?: ReactNode; children: ReactNode; className?: string; /** Content that draws its own surface, like a calendar or a chart. */ flush?: boolean }) {
  return (
    <section className={cn("flex flex-col gap-2", className)}>
      {label || action ? (
        <div className="flex h-6 items-center gap-2 px-1">
          {label ? <h2 className="label-mono text-muted-foreground">{label}</h2> : null}
          {typeof count === "number" ? <span className="num text-muted-foreground/70 text-xs">{count}</span> : null}
          {action ? <div className="ml-auto">{action}</div> : null}
        </div>
      ) : null}
      <div className={cn("bg-panel border-border/50 rounded-xl border", flush ? "overflow-hidden" : "p-1")}>{children}</div>
    </section>
  );
}

export interface RowProps {
  leading?: ReactNode;
  /** Mono identifier before the title, like FR-12. */
  id?: string;
  title: ReactNode;
  meta?: ReactNode;
  trailing?: ReactNode;
  /** Opens something in place (a drawer). */
  onClick?: () => void;
  /** Goes somewhere: the row becomes a link. */
  href?: string;
  className?: string;
  size?: "default" | "tall";
  active?: boolean;
}

/** One row: 40 px (48 px with two lines). It lifts on hover instead of sitting on a rule. */
export function Row({ leading, id, title, meta, trailing, onClick, href, className, size = "default", active = false }: RowProps) {
  const interactive = Boolean(onClick || href);
  const classes = cn(
    "row-item flex w-full items-center gap-3 px-3 text-left",
    size === "tall" ? "min-h-12 py-2" : "min-h-10 py-1.5",
    interactive && "hover:bg-accent/60 cursor-pointer",
    active && "bg-accent/70",
    className,
  );
  const content = (
    <>
      {leading ? <span className="flex w-4 shrink-0 items-center justify-center">{leading}</span> : null}
      {id ? <span className="num text-muted-foreground w-12 shrink-0 text-xs">{id}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[0.8125rem] font-medium">{title}</span>
        {meta ? <span className="text-muted-foreground truncate text-xs">{meta}</span> : null}
      </span>
      {trailing ? <span className="flex shrink-0 items-center gap-3">{trailing}</span> : null}
    </>
  );
  if (href) {
    return (
      <Link href={href} onClick={onClick} className={classes}>
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {content}
      </button>
    );
  }
  return <div className={classes}>{content}</div>;
}

export function EmptyRow({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground px-3 py-4 text-sm">{children}</p>;
}

/** The padded column every screen's body sits in. */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-5 px-4 py-4 md:px-6 md:py-5", className)}>{children}</div>;
}
