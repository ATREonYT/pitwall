import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
export function PageHeader({ title, subtitle, tabs, actions, className }: { title: string; subtitle?: string; tabs?: ReactNode; actions?: ReactNode; className?: string }) {
  return <div className={cn("workspace-page-header bg-background sticky top-12 z-10 md:top-0", className)}>
    <div className="gutter flex min-h-24 items-center gap-3 px-4 py-5 md:px-6">
      <div className="min-w-0"><h1 className="page-title">{title}</h1>{subtitle && <p className="text-muted-foreground mt-1 text-xs">{subtitle}</p>}</div>
      {actions && <div className="ml-auto flex shrink-0 items-center gap-1.5">{actions}</div>}
    </div>
    {tabs && <div className="gutter overflow-x-auto px-4 pb-4 md:px-6">{tabs}</div>}
  </div>;
}
