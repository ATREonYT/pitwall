import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A section of rows: a quiet mono label, an optional count, then hairline rows. */
export function Section({ label, count, action, children, className }: { label: string; count?: number; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col", className)}>
      <div className="flex h-9 items-center gap-2 px-4 md:px-6">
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
  title: ReactNode;
  meta?: ReactNode;
  trailing?: ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  /** 40px by default; 48px for rows with two lines. */
  size?: "default" | "tall";
}

/** One hairline row. Title on the left, quiet metadata, properties on the right. */
export function Row({ leading, title, meta, trailing, onClick, className, size = "default" }: RowProps) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "row-hairline hover:bg-accent/40 flex w-full items-center gap-3 px-4 text-left transition-colors md:px-6",
        size === "tall" ? "min-h-12 py-2" : "min-h-10 py-1.5",
        onClick && "cursor-pointer",
        className,
      )}
    >
      {leading ? <span className="flex w-5 shrink-0 items-center justify-center">{leading}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13.5px] font-medium">{title}</span>
        {meta ? <span className="text-muted-foreground truncate text-xs">{meta}</span> : null}
      </span>
      {trailing ? <span className="flex shrink-0 items-center gap-2">{trailing}</span> : null}
    </Tag>
  );
}

export function EmptyRow({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground row-hairline px-4 py-4 text-sm md:px-6">{children}</p>;
}
