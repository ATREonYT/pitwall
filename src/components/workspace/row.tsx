import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A section of rows: a quiet mono label, an optional count, then hairline rows. */
export function Section({ label, count, action, children, className }: { label: string; count?: number; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col", className)}>
      <div className="flex h-9 items-center gap-2 px-4 md:px-5">
        <h2 className="label-mono text-muted-foreground">{label}</h2>
        {typeof count === "number" ? <span className="num text-muted-foreground text-xs">{count}</span> : null}
        {action ? <div className="ml-auto">{action}</div> : null}
      </div>
      <div className="border-t">{children}</div>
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

/** One hairline row, 40 px (48 px with two lines). Click opens the thing (a drawer) or goes there (a link); nothing else in the row is a button. */
export function Row({ leading, id, title, meta, trailing, onClick, href, className, size = "default", active = false }: RowProps) {
  const interactive = Boolean(onClick || href);
  const classes = cn(
    "row-hairline flex w-full items-center gap-3 px-4 text-left transition-colors md:px-5",
    size === "tall" ? "min-h-12 py-2" : "min-h-10 py-1.5",
    interactive && "hover:bg-accent/40 cursor-pointer",
    active && "bg-accent/50",
    className,
  );
  const content = (
    <>
      {leading ? <span className="flex w-4 shrink-0 items-center justify-center">{leading}</span> : null}
      {id ? <span className="num text-muted-foreground w-12 shrink-0 text-xs">{id}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px] font-medium">{title}</span>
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
  return <p className="text-muted-foreground row-hairline px-4 py-4 text-sm md:px-5">{children}</p>;
}
