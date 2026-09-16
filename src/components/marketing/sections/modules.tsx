import type { ReactNode } from "react";
import { MiniEvidence, MiniGantt, MiniHandbook, MiniMoney, MiniSpecCheck, MiniTasks, MiniVersions, MiniWorkshop } from "@/components/marketing/illustrations";
import { Reveal } from "@/components/marketing/ui/reveal";
import { Section } from "@/components/marketing/ui/section";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.marketing.modules;

const ART: Record<string, ReactNode> = {
  plan: <MiniGantt tall />,
  today: <MiniTasks />,
  log: <MiniVersions />,
  spec: <MiniSpecCheck />,
  workshop: <MiniWorkshop />,
  money: <MiniMoney />,
  evidence: <MiniEvidence />,
  handbook: <MiniHandbook />,
};

/** Bento layout: the planner and the spec check get the big panels. */
const SPAN: Record<string, string> = {
  plan: "lg:col-span-2 lg:row-span-2",
  spec: "lg:col-span-2",
};

export function Modules() {
  return (
    <Section id="modules">
      <div className="max-w-container mx-auto flex flex-col gap-12 lg:gap-16">
        <Reveal className="flex flex-col gap-4">
          <p className="label-mono text-brand">{t.eyebrow}</p>
          <h2 className="font-display max-w-[16ch] text-5xl sm:text-7xl">{t.title}</h2>
          <p className="text-muted-foreground max-w-[56ch] text-balance sm:text-lg">{t.lede}</p>
        </Reveal>
        <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.items.map((item, index) => (
            <Reveal key={item.key} delay={(index % 4) * 60} className={cn("flex", SPAN[item.key])}>
              <article className="group bg-card hover:border-brand/60 relative flex w-full flex-col justify-between gap-6 overflow-hidden rounded-2xl border p-5 transition-[transform,border-color] duration-300 hover:-translate-y-0.5 sm:p-6">
                <div className="flex items-center justify-between">
                  <span className="label-mono text-muted-foreground">
                    {t.indexLabel} {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="label-mono text-brand">{item.kicker}</span>
                </div>
                <div className="text-muted-foreground transition-transform duration-500 group-hover:scale-[1.03]">{ART[item.key]}</div>
                <div className="flex flex-col gap-2">
                  <h3 className="font-display text-3xl">{item.title}</h3>
                  <p className="text-muted-foreground text-sm text-balance sm:text-base">{item.description}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}
