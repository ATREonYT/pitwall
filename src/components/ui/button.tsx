import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "ghost";
export type ButtonSize = "default" | "compact";

/**
 * Button rules from DESIGN.md §4: primary is accent fill with accent-ink text, ghost is a
 * hairline; height 40 (36 compact); condensed uppercase 15px label with .06em tracking.
 * Use this for anything that should look like a button, including a Link.
 */
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "default", className?: string): string {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm border px-5 font-display text-15 font-bold uppercase tracking-button transition-colors duration-150 ease-ui disabled:pointer-events-none disabled:opacity-50",
    size === "compact" ? "h-9" : "h-10",
    variant === "primary"
      ? "border-transparent bg-accent text-accent-ink hover:bg-accent-hover"
      : "border-line bg-transparent text-ink hover:border-ink",
    className,
  );
}

export interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ variant = "primary", size = "default", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}
