import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Columns side by side, separated by space. */
export function Kanban({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-4 overflow-x-auto pb-1 md:auto-cols-auto md:grid-flow-row md:grid-cols-4 md:overflow-visible", className)}>{children}</div>;
}

/**
 * One column. The cards are the only surfaces: the column itself is a label and a stack, so the
 * board reads as work rather than as four empty containers.
 */
export function KanbanColumn({ column, label, count, meta, tone = "muted", over = false, icon, children, className }: { column: string; label: string; count: number; meta?: ReactNode; tone?: "muted" | "brand" | "ok" | "danger"; over?: boolean; icon?: ReactNode; children: ReactNode; className?: string }) {
  const dots = { muted: "bg-muted-foreground", brand: "bg-brand", ok: "bg-ok", danger: "bg-danger" } as const;
  return (
    <section data-drop-column={column} aria-label={label} className={cn("flex flex-col gap-2", className)}>
      <header className={cn("flex h-7 shrink-0 items-center gap-2 px-1 text-[0.8125rem] font-medium transition-colors", over && "text-brand-foreground")}>
        {icon ?? <span className={cn("size-1.5 rounded-full", dots[tone])} aria-hidden="true" />}
        {label}
        <span className="num text-muted-foreground/70 text-xs">{count}</span>
        {meta ? <span className="num text-muted-foreground/70 ml-auto text-xs">{meta}</span> : null}
      </header>
      <div className={cn("flex min-h-24 flex-1 flex-col gap-2 rounded-xl transition-colors", over && "bg-brand/5 outline-brand/40 -outline-offset-2 outline-1 outline-dashed")}>{children}</div>
    </section>
  );
}
