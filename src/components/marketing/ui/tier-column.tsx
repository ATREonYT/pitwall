import { cva, type VariantProps } from "class-variance-authority";
import { CircleCheckBig } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

/** Launch UI's pricing column, adapted: no price, just who it is for and what they get. */
const tierColumnVariants = cva("max-w-container relative flex flex-col gap-6 overflow-hidden rounded-2xl p-8 shadow-xl", {
  variants: {
    variant: {
      default: "glass-1 to-transparent dark:glass-3",
      glow: "glass-2 to-transparent dark:glass-3 after:content-[''] after:absolute after:-top-[128px] after:left-1/2 after:h-[128px] after:w-[100%] after:max-w-[960px] after:-translate-x-1/2 after:rounded-[50%] dark:after:bg-foreground/30 after:blur-[72px]",
      "glow-brand":
        "glass-3 from-card/100 to-card/100 dark:glass-4 after:content-[''] after:absolute after:-top-[128px] after:left-1/2 after:h-[128px] after:w-[100%] after:max-w-[960px] after:-translate-x-1/2 after:rounded-[50%] after:bg-brand-foreground/70 after:blur-[72px]",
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
  return (
    <div className={cn(tierColumnVariants({ variant, className }))} {...props}>
      <hr
        className={cn(
          "via-foreground/60 absolute top-0 left-[10%] h-[1px] w-[80%] border-0 bg-linear-to-r from-transparent to-transparent",
          variant === "glow-brand" && "via-brand",
        )}
      />
      <div className="flex flex-col gap-3">
        <p className="label-mono text-muted-foreground">{kicker}</p>
        <h3 className="font-display text-3xl">{title}</h3>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      <hr className="border-input" />
      <ul className="flex flex-col gap-2">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-2 text-sm">
            <CircleCheckBig className="text-muted-foreground size-4 shrink-0" />
            {feature}
          </li>
        ))}
      </ul>
    </div>
  );
}
