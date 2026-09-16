import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Panel header (DESIGN.md §4): 11px mono uppercase label on bg-2 with a hairline below. */
export function PanelHeader({ label, children, className }: { label: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex h-9 items-center justify-between border-b border-line bg-bg-2 px-4 lg:px-5", className)}>
      <span className="label-mono text-muted">{label}</span>
      {children}
    </div>
  );
}
