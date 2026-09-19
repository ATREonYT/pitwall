import type { ReactNode } from "react";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

/** The bar above a view: title, tabs, actions. It sits on the canvas with nothing ruled under it. */
export function PageHeader({ title, example = false, tabs, actions, className }: { title: string; example?: boolean; tabs?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn("bg-background sticky top-12 z-10 flex flex-col md:top-0", className)}>
      <div className="flex h-14 items-center gap-3 px-4 md:px-6">
        <h1 className="text-[1.0625rem] font-semibold tracking-[-0.01em]">{title}</h1>
        {example ? <span className="label-mono text-muted-foreground/70 hidden sm:inline">{messages.workspace.example}</span> : null}
        {tabs ? <div className="ml-2 hidden md:block">{tabs}</div> : null}
        {actions ? <div className="ml-auto flex items-center gap-2">{actions}</div> : null}
      </div>
      {tabs ? <div className="overflow-x-auto px-3 pb-2 md:hidden">{tabs}</div> : null}
    </div>
  );
}
