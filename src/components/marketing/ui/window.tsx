import type { ReactNode } from "react";
import { Mark } from "@/components/ui/wordmark";
import { cn } from "@/lib/utils";

/** A product window: rounded, hairline, with a slim title bar. */
export function Window({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("bg-background border-border/60 overflow-hidden rounded-[1.25rem] border", className)}>
      <div className="flex items-center gap-2 px-4 py-3">
        <Mark className="text-brand size-3.5" simple />
        <span className="label-mono text-muted-foreground">{title}</span>
      </div>
      {children}
    </div>
  );
}
