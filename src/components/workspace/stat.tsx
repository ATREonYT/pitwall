import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A strip of inline figures with hairlines between them, not boxes. */
export function StatStrip({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-stretch divide-x border-b", className)}>{children}</div>;
}

export function Stat({ label, value, unit, tone = "default", children }: { label: string; value: ReactNode; unit?: string; tone?: "default" | "danger" | "brand" | "ok"; children?: ReactNode }) {
  return (
    <div className="flex min-w-[9rem] flex-1 flex-col justify-center gap-0.5 px-4 py-3 md:px-6">
      <span className="label-mono text-muted-foreground">{label}</span>
      <span className={cn("font-display flex items-baseline gap-1 text-[28px] leading-none font-semibold tracking-tight", tone === "danger" && "text-danger", tone === "brand" && "text-brand-foreground", tone === "ok" && "text-ok")}>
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
    <div className={cn("bg-accent h-1 w-full overflow-hidden rounded-[1px]", className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <div className={cn("h-full rounded-r-[2px]", tones[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}
