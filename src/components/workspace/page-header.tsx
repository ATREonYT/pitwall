import type { ReactNode } from "react";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

/** The one bar above a view: title, tabs, actions. It recedes; the rows carry the weight. */
export function PageHeader({ title, example = false, tabs, actions, className }: { title: string; example?: boolean; tabs?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn("bg-background/95 sticky top-12 z-10 flex flex-col border-b backdrop-blur-sm md:top-0", className)}>
      <div className="flex h-10 items-center gap-3 px-4 md:px-5">
        <h1 className="text-[15px] font-semibold tracking-tight">{title}</h1>
        {example ? <span className="label-mono text-muted-foreground hidden sm:inline">{messages.workspace.example}</span> : null}
        {tabs ? <div className="ml-1 hidden md:block">{tabs}</div> : null}
        {actions ? <div className="ml-auto flex items-center gap-1.5">{actions}</div> : null}
      </div>
      {tabs ? <div className="overflow-x-auto px-3 pb-1.5 md:hidden">{tabs}</div> : null}
    </div>
  );
}
