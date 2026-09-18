import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Columns of rows. Cards would be boxes; these are the same hairline rows, grouped. */
export function Kanban({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid gap-px overflow-x-auto md:grid-cols-4", className)}>{children}</div>;
}

export function KanbanColumn({ label, count, children, tone = "muted" }: { label: string; count: number; children: ReactNode; tone?: "muted" | "brand" | "ok" | "danger" }) {
  const dot = { muted: "bg-muted-foreground", brand: "bg-brand", ok: "bg-ok", danger: "bg-danger" } as const;
  return (
    <div className="bg-background flex min-w-[16rem] flex-col md:min-w-0">
      <div className="flex h-9 items-center gap-2 border-b px-4">
        <span className={cn("size-1.5 rounded-full", dot[tone])} aria-hidden="true" />
        <span className="text-[13px] font-medium">{label}</span>
        <span className="num text-muted-foreground text-xs">{count}</span>
      </div>
      <div className="flex flex-col">{children}</div>
    </div>
  );
}
