import type { ReactNode } from "react";
import { PlannerScreen } from "@/components/marketing/screens/planner";
import { SpecScreen } from "@/components/marketing/screens/spec";
import { VersionsScreen } from "@/components/marketing/screens/versions";
import { WorkshopScreen } from "@/components/marketing/screens/workshop";
import { Reveal } from "@/components/marketing/ui/reveal";
import { Section } from "@/components/marketing/ui/section";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.marketing.modules;

/** The four screens that get the big panels, in the order they appear. */
const FEATURED: { key: string; screen: ReactNode; layout: "wide" | "half" | "wide-reverse" }[] = [
  { key: "plan", screen: <PlannerScreen />, layout: "wide" },
  { key: "spec", screen: <SpecScreen />, layout: "half" },
  { key: "log", screen: <VersionsScreen />, layout: "half" },
  { key: "workshop", screen: <WorkshopScreen />, layout: "wide-reverse" },
];

function Panel({ index, item, screen, layout }: { index: number; item: (typeof t.items)[number]; screen: ReactNode; layout: "wide" | "half" | "wide-reverse" }) {
  const wide = layout !== "half";
  return (
    <article className={cn("group flex flex-col gap-6", wide && "lg:grid lg:grid-cols-12 lg:items-end lg:gap-10", layout === "half" && "lg:col-span-6")}>
      <div className={cn("parallax-media min-w-0", wide && "lg:col-span-8", layout === "wide-reverse" && "lg:order-2")}>
        <div className="shadow-xl transition-transform duration-500 group-hover:-translate-y-1">{screen}</div>
      </div>
      <div className={cn("flex flex-col gap-3", wide && "lg:col-span-4", layout === "wide-reverse" && "lg:order-1")}>
        <span className="num text-muted-foreground text-sm">{String(index).padStart(2, "0")}</span>
        <div className="flex items-center gap-3">
          <span className="label-mono text-brand">{item.kicker}</span>
        </div>
        <h3 className="font-display text-4xl sm:text-5xl">{item.title}</h3>
        <p className="text-muted-foreground max-w-[44ch] text-balance sm:text-lg">{item.description}</p>
      </div>
    </article>
  );
}

export function Modules() {
  const byKey = new Map(t.items.map((item) => [item.key, item]));
  const rest = t.items.filter((item) => !FEATURED.some((entry) => entry.key === item.key));
  return (
    <Section id="modules" className="overflow-hidden">
      <div className="max-w-container mx-auto flex flex-col gap-16 lg:gap-24">
        <Reveal className="grid gap-4 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div className="flex flex-col gap-4">
            <p className="label-mono text-brand">{t.eyebrow}</p>
            <h2 className="font-display max-w-[16ch] text-5xl sm:text-7xl">{t.title}</h2>
          </div>
          <p className="text-muted-foreground max-w-[52ch] text-balance sm:text-lg lg:justify-self-end">{t.lede}</p>
        </Reveal>
        <div className="grid gap-16 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-24">
          {FEATURED.map((entry, index) => {
            const item = byKey.get(entry.key);
            if (!item) return null;
            return (
              <Reveal key={entry.key} className={cn("min-w-0", entry.layout === "half" ? "lg:col-span-6" : "lg:col-span-12")}>
                <Panel index={index + 1} item={item} screen={entry.screen} layout={entry.layout} />
              </Reveal>
            );
          })}
        </div>
        <Reveal className="flex flex-col gap-6">
          <h3 className="label-mono text-muted-foreground">{t.moreTitle}</h3>
          <ul className="grid border-t sm:grid-cols-2">
            {rest.map((item, index) => (
              <li key={item.key} className={cn("group flex gap-4 border-b py-5", index % 2 === 0 && "sm:border-r sm:pr-8", index % 2 === 1 && "sm:pl-8")}>
                <span className="num text-muted-foreground pt-1 text-sm">{String(FEATURED.length + index + 1).padStart(2, "0")}</span>
                <div className="flex flex-col gap-1">
                  <span className="font-display group-hover:text-brand text-2xl transition-colors">{item.title}</span>
                  <span className="text-muted-foreground text-sm">{item.description}</span>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </Section>
  );
}
