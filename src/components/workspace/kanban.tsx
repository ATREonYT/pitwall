import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Columns side by side on wide screens, a horizontal strip of columns on phones. */
export function Kanban({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid auto-cols-[minmax(16rem,1fr)] grid-flow-col overflow-x-auto md:auto-cols-auto md:grid-flow-row md:grid-cols-4 md:overflow-visible", className)}>{children}</div>;
}

/** One status column. `column` is its drop id; `over` lights it up while a card hovers. */
export function KanbanColumn({ column, label, count, meta, tone = "muted", over = false, icon, children, className }: { column: string; label: string; count: number; meta?: ReactNode; tone?: "muted" | "brand" | "ok" | "danger"; over?: boolean; icon?: ReactNode; children: ReactNode; className?: string }) {
  const dots = { muted: "bg-muted-foreground", brand: "bg-brand", ok: "bg-ok", danger: "bg-danger" } as const;
  return (
    <section data-drop-column={column} aria-label={label} className={cn("flex min-h-56 flex-col border-r last:border-r-0", over && "bg-brand/5", className)}>
      <header className={cn("flex h-9 items-center gap-2 border-b px-3 text-[13px] font-medium", over && "text-brand-foreground")}>
        {icon ?? <span className={cn("size-1.5 rounded-full", dots[tone])} aria-hidden="true" />}
        {label}
        <span className="num text-muted-foreground text-xs">{count}</span>
        {meta ? <span className="num text-muted-foreground ml-auto text-xs">{meta}</span> : null}
      </header>
      <div className={cn("flex flex-1 flex-col transition-colors", over && "outline-brand/40 -outline-offset-2 outline-dashed")}>{children}</div>
    </section>
  );
}
