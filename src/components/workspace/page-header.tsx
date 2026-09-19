import type { ReactNode } from "react";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

/** The bar above a view: title, tabs, actions. It sits on the canvas with nothing ruled under it. */
export function PageHeader({ title, subtitle, example = false, tabs, actions, className }: { title: string; subtitle?: string; example?: boolean; tabs?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn("bg-background sticky top-12 z-10 flex flex-col md:top-0", className)}>
      <div className="gutter flex h-16 items-center gap-3 px-4 md:px-6">
        <h1 className="page-title">{title}</h1>
        {subtitle ? <span className="text-muted-foreground hidden truncate text-xs lg:inline">{subtitle}</span> : null}
        {example ? <span className="label-mono text-muted-foreground/70 hidden sm:inline">{messages.workspace.example}</span> : null}
        {tabs ? <div className="ml-2 hidden md:block">{tabs}</div> : null}
        {actions ? <div className="ml-auto flex min-w-0 shrink-0 items-center gap-1.5">{actions}</div> : null}
      </div>
      {tabs ? <div className="gutter overflow-x-auto px-3 pb-2 md:hidden">{tabs}</div> : null}
    </div>
  );
}
