import * as React from "react";
import { cn } from "@/lib/utils";

export interface MarqueeProps extends React.ComponentProps<"div"> {
  /** Seconds for one full loop. */
  duration?: number;
  reverse?: boolean;
}

/** Endless horizontal ticker. Content is duplicated once for the loop; the copy is hidden from assistive tech. */
export function Marquee({ children, duration = 40, reverse = false, className, ...props }: MarqueeProps) {
  const style = { "--marquee-duration": `${duration}s` } as React.CSSProperties;
  return (
    <div data-slot="marquee" className={cn("flex w-full overflow-hidden", className)} style={style} {...props}>
      <div className={cn("animate-marquee flex w-max shrink-0 items-center motion-reduce:animate-none", reverse && "[animation-direction:reverse]")}>
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
