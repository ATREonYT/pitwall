import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Columns side by side, separated by space. */
export function Kanban({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-1 md:auto-cols-auto md:grid-flow-row md:grid-cols-4 md:overflow-visible", className)}>{children}</div>;
}

/** One column as its own panel. `column` is its drop id; `over` lights it up while a card hovers. */
export function KanbanColumn({ column, label, count, meta, tone = "muted", over = false, icon, children, className }: { column: string; label: string; count: number; meta?: ReactNode; tone?: "muted" | "brand" | "ok" | "danger"; over?: boolean; icon?: ReactNode; children: ReactNode; className?: string }) {
  const dots = { muted: "bg-muted-foreground", brand: "bg-brand", ok: "bg-ok", danger: "bg-danger" } as const;
  return (
    <section data-drop-column={column} aria-label={label} className={cn("bg-panel border-border/50 flex min-h-56 flex-col rounded-xl border transition-colors", over && "border-brand/60 bg-brand/5", className)}>
      <header className="flex h-10 shrink-0 items-center gap-2 px-3 text-[13px] font-medium">
        {icon ?? <span className={cn("size-1.5 rounded-full", dots[tone])} aria-hidden="true" />}
        {label}
        <span className="num text-muted-foreground/70 text-xs">{count}</span>
        {meta ? <span className="num text-muted-foreground/70 ml-auto text-xs">{meta}</span> : null}
      </header>
      <div className="flex flex-1 flex-col gap-1 p-1 pt-0">{children}</div>
    </section>
  );
}
