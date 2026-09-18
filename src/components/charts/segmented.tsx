import { cn } from "@/lib/utils";

/**
 * Progress as counted blocks, the way a battery or a lap-sector display shows it: `done` of
 * `total`, 2px gaps, the fill in the accent or a status colour. Reads exactly, not roughly.
 */
export function Segmented({ done, total, tone = "brand", max = 24, className, label }: { done: number; total: number; tone?: "brand" | "ok" | "warn" | "danger" | "muted"; max?: number; className?: string; label?: string }) {
  const blocks = Math.min(total, max);
  const filled = total > 0 ? Math.round((done / total) * blocks) : 0;
  const tones = { brand: "bg-brand", ok: "bg-ok", warn: "bg-warn", danger: "bg-danger", muted: "bg-muted-foreground" } as const;
  return (
    <span role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total} aria-label={label} className={cn("inline-flex h-2 items-stretch gap-0.5", className)}>
      {Array.from({ length: Math.max(1, blocks) }, (_, i) => (
        <span key={i} className={cn("w-full min-w-1 flex-1 rounded-[1px]", i < filled ? tones[tone] : "bg-accent")} />
      ))}
    </span>
  );
}
