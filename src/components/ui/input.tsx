import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

/** Form controls: 40px tall, hairline border, bg surface. Native selects stay native; color-scheme keeps them dark. */
const controlClasses =
  "h-10 w-full rounded-md border border-line bg-bg px-3 text-16 text-ink transition-colors duration-150 placeholder:text-muted hover:border-muted disabled:opacity-50 aria-invalid:border-danger";

export function Input({ className, ...props }: ComponentPropsWithoutRef<"input">) {
  return <input className={cn(controlClasses, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentPropsWithoutRef<"select">) {
  return <select className={cn(controlClasses, className)} {...props} />;
}
