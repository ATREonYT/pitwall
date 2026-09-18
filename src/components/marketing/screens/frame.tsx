import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared chrome for the product screens shown on the landing page. */
export function ScreenFrame({ title, meta, children, className }: { title: string; meta?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("bg-card text-card-foreground flex w-full min-w-0 flex-col overflow-hidden rounded-3xl border", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b px-4 py-2.5">
        <span className="label-mono text-muted-foreground">{title}</span>
        {meta ? <span className="label-mono text-muted-foreground flex flex-wrap items-center gap-2">{meta}</span> : null}
      </div>
      {children}
    </div>
  );
}

export function Chip({ tone = "muted", children }: { tone?: "muted" | "ok" | "warn" | "danger" | "brand"; children: ReactNode }) {
  const tones = {
    muted: "bg-accent text-muted-foreground",
    ok: "bg-ok-dim text-ok",
    warn: "bg-warn-dim text-warn",
    danger: "bg-danger-dim text-danger",
    brand: "bg-brand text-primary-foreground",
  } as const;
  return <span className={cn("label-mono inline-flex items-center rounded px-1.5 py-0.5 whitespace-nowrap", tones[tone])}>{children}</span>;
}
