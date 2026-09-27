import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Headline figures, spaced apart. No boxes, no rules between them. */
export function StatStrip({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-start gap-x-10 gap-y-4 px-1", className)}>{children}</div>;
}

export function Stat({ label, value, unit, tone = "default", children }: { label: string; value: ReactNode; unit?: string; tone?: "default" | "danger" | "brand" | "ok"; children?: ReactNode }) {
  return (
    <div className="flex min-w-24 flex-col gap-1.5">
      <span className="col-head">{label}</span>
      <span className={cn("metric flex items-baseline gap-1.5", tone === "danger" && "text-danger", tone === "brand" && "text-brand-foreground", tone === "ok" && "text-ok")}>
        {value}
        {unit ? <span className="text-muted-foreground text-xs font-normal">{unit}</span> : null}
      </span>
      {children}
    </div>
  );
}

/** Thin progress line for money and checklists. */
export function Meter({ value, max, tone = "brand", className }: { value: number; max: number; tone?: "brand" | "ok" | "warn" | "danger"; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const tones = { brand: "bg-brand", ok: "bg-ok", warn: "bg-warn", danger: "bg-danger" } as const;
  return (
    <div className={cn("bg-accent h-1.5 w-full overflow-hidden rounded-full", className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <div className={cn("h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none", tones[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}
