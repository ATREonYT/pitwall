import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A stacked page panel: rounded, opaque, pinned from lg up so the next one slides over it. */
export function Panel({ id, children, className, tone = "dark" }: { id?: string; children: ReactNode; className?: string; tone?: "dark" | "black" | "light" }) {
  return (
    <section
      id={id}
      className={cn(
        "stack-panel flex min-h-svh flex-col overflow-hidden rounded-t-[32px] border-t px-5 py-14 sm:px-8 sm:py-20 lg:px-12 lg:py-24 shadow-[0_-24px_60px_-30px_rgba(0,0,0,0.8)]",
        tone === "dark" && "bg-background border-border",
        tone === "black" && "bg-sidebar border-sidebar-border",
        tone === "light" && "bg-light text-sidebar border-light",
        className,
      )}
    >
      {children}
    </section>
  );
}
