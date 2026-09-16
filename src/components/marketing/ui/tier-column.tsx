import { cva, type VariantProps } from "class-variance-authority";
import { CircleCheckBig } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

/** Launch UI's pricing column, adapted: no price, and an `inverse` variant for the brand-yellow block. */
const tierColumnVariants = cva("relative flex flex-col gap-6 overflow-hidden rounded-2xl p-6 sm:p-8", {
  variants: {
    variant: {
      default: "glass-1 to-transparent dark:glass-3 shadow-xl",
      inverse: "border-primary-foreground/20 bg-primary-foreground/[0.06] border text-primary-foreground",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export interface TierColumnProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof tierColumnVariants> {
  kicker: string;
  title: string;
  description: string;
  features: string[];
}

export function TierColumn({ kicker, title, description, features, variant, className, ...props }: TierColumnProps) {
  const inverse = variant === "inverse";
  return (
    <div className={cn(tierColumnVariants({ variant, className }))} {...props}>
      <div className="flex flex-col gap-3">
        <p className={cn("label-mono", inverse ? "text-primary-foreground/70" : "text-muted-foreground")}>{kicker}</p>
        <h3 className="font-display text-3xl sm:text-4xl">{title}</h3>
        <p className={cn("text-sm sm:text-base", inverse ? "text-primary-foreground/80" : "text-muted-foreground")}>{description}</p>
      </div>
      <hr className={inverse ? "border-primary-foreground/20" : "border-input"} />
      <ul className="flex flex-col gap-2">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-2 text-sm">
            <CircleCheckBig className={cn("size-4 shrink-0", inverse ? "text-primary-foreground/80" : "text-muted-foreground")} />
            {feature}
          </li>
        ))}
      </ul>
    </div>
  );
}
