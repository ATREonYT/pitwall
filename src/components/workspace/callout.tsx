import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A slim, full-width notice row. One icon, one sentence, one action. */
export function Callout({ icon, children, action, tone = "brand", className }: { icon?: ReactNode; children: ReactNode; action?: ReactNode; tone?: "brand" | "warn" | "danger"; className?: string }) {
  const tones = { brand: "bg-brand/8 text-foreground", warn: "bg-warn-dim/60", danger: "bg-danger-dim/60" } as const;
  return (
    <div className={cn("flex min-h-10 items-center gap-3 border-b px-4 py-2 text-sm md:px-6", tones[tone], className)}>
      {icon ? <span className="text-brand-foreground flex shrink-0">{icon}</span> : null}
      <span className="min-w-0 flex-1">{children}</span>
      {action ? <span className="shrink-0">{action}</span> : null}
    </div>
  );
}
