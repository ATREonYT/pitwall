import type { ReactNode } from "react";
import { Mark } from "@/components/ui/wordmark";
import { cn } from "@/lib/utils";

/** A product window: rounded, hairline, with a slim title bar. */
export function Window({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("bg-card glow-brand overflow-hidden rounded-3xl border", className)}>
      <div className="bg-background/60 flex items-center gap-2 border-b px-4 py-2.5">
        <Mark className="text-brand size-3.5" simple />
        <span className="label-mono text-muted-foreground">{title}</span>
      </div>
      {children}
    </div>
  );
}
