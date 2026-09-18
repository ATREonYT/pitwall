import type { ReactNode } from "react";
import { Lift, Reveal } from "@/components/motion/reveal";
import { PlannerScreen } from "@/components/marketing/screens/planner";
import { SpecScreen } from "@/components/marketing/screens/spec";
import { VersionsScreen } from "@/components/marketing/screens/versions";
import { Section } from "@/components/marketing/ui/section";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.marketing.product;

const SCREENS: Record<string, ReactNode> = {
  plan: <PlannerScreen />,
  car: <VersionsScreen />,
  spec: <SpecScreen />,
};

/** Three lines, three screens. Show, don't tell. */
export function Product() {
  return (
    <Section id="product" className="pt-8 sm:pt-12 md:pt-16">
      <div className="mx-auto flex max-w-6xl flex-col gap-24 md:gap-32">
        {t.shots.map((shot, index) => {
          const flip = index % 2 === 1;
          return (
            <div key={shot.key} className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <Reveal className={cn("lg:col-span-4", flip && "lg:order-2")}>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl">{shot.line}</h2>
              </Reveal>
              <Reveal delay={0.1} className={cn("min-w-0 lg:col-span-8", flip && "lg:order-1")}>
                <Lift>
                  <div className="glow-brand rounded-3xl">{SCREENS[shot.key]}</div>
                </Lift>
              </Reveal>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
