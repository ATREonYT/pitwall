import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

/**
 * The view header, Linear-style: one slim row with the title, optional tabs, and actions on the
 * right. It recedes so the rows below carry the weight.
 */
export function PageHeader({ title, example = false, tabs, actions, className }: { title: string; example?: boolean; tabs?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn("bg-background/90 sticky top-14 z-10 flex flex-col border-b backdrop-blur-sm md:top-12", className)}>
      <div className="flex h-12 items-center gap-3 px-4 md:px-6">
        <h1 className="text-[15px] font-semibold tracking-tight">{title}</h1>
        {example ? (
          <Badge variant="outline" className="rounded-full text-[11px] font-normal">
            {messages.workspace.example}
          </Badge>
        ) : null}
        {tabs ? <div className="ml-2 hidden md:block">{tabs}</div> : null}
        {actions ? <div className="ml-auto flex items-center gap-1.5">{actions}</div> : null}
      </div>
      {tabs ? <div className="overflow-x-auto px-4 pb-2 md:hidden">{tabs}</div> : null}
    </div>
  );
}
