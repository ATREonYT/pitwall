import { ArrowUpRight } from "lucide-react";
import { sourceName, type Tip } from "@/lib/build/tips";
import { fill, messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.tips;
const items = t.items as Record<string, { title: string; body: string }>;

/** A few tips, each a line of title and a sentence or two, with where to read more when there is somewhere. */
export function TipList({ tips, className }: { tips: Tip[]; className?: string }) {
  if (tips.length === 0) return null;
  return (
    <ul className={cn("flex flex-col gap-3", className)}>
      {tips.map((tip) => {
        const copy = items[tip.id];
        if (!copy) return null;
        return (
          <li key={tip.id} className="border-foreground/15 flex flex-col gap-1 border-l-2 pl-3">
            <span className="text-muted-foreground text-[0.6875rem]">{t.areas[tip.area]}</span>
            <span className="text-[0.8125rem] font-medium text-pretty">{copy.title}</span>
            <span className="text-muted-foreground text-[0.8125rem] leading-relaxed text-pretty">{copy.body}</span>
            {tip.source ? (
              <a href={tip.source} target="_blank" rel="noreferrer" className="text-foreground/80 hover:text-foreground inline-flex w-fit items-center gap-1 text-xs underline-offset-4 hover:underline">
                {fill(t.source, { site: sourceName(tip.source) })}
                <ArrowUpRight className="size-3" aria-hidden="true" />
              </a>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
