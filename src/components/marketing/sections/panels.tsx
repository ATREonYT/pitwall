import { ArrowUpRight, Car, CircleDollarSign, FolderOpen, GanttChart } from "lucide-react";
import type { ReactNode } from "react";
import { Lift, Reveal } from "@/components/motion/reveal";
import { WordReveal } from "@/components/motion/word-reveal";
import { PlannerScreen } from "@/components/marketing/screens/planner";
import { SpecScreen } from "@/components/marketing/screens/spec";
import { VersionsScreen } from "@/components/marketing/screens/versions";
import { Panel } from "@/components/marketing/ui/panel";
import { Window } from "@/components/marketing/ui/window";
import { TodayScreen } from "@/components/today/today-screen";
import { messages } from "@/lib/messages";
import { exampleToday } from "@/lib/today/example";

const t = messages.marketing;
const ICONS: Record<string, ReactNode> = {
  plan: <GanttChart className="size-5" aria-hidden="true" />,
  car: <Car className="size-5" aria-hidden="true" />,
  money: <CircleDollarSign className="size-5" aria-hidden="true" />,
  portfolio: <FolderOpen className="size-5" aria-hidden="true" />,
};

function Heading({ text, closing, align = "left" }: { text: string; closing?: string; align?: "left" | "right" }) {
  return (
    <div className={align === "right" ? "flex flex-col gap-4 lg:items-end lg:text-right" : "flex flex-col gap-4"}>
      <WordReveal text={text} className="display-caps max-w-[14ch] text-[clamp(2.5rem,6.5vw,6rem)]" />
      {closing ? (
        <Reveal delay={0.3}>
          <p className="text-muted-foreground max-w-[36ch] text-lg sm:text-xl">{closing}</p>
        </Reveal>
      ) : null}
    </div>
  );
}

/** Panel two: the day. */
export function TodayPanel() {
  return (
    <Panel id="product" tone="dark">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 lg:gap-14">
        <Heading text={t.panels.today.line} closing={t.panels.today.closing} />
        <Reveal delay={0.1}>
          <Lift>
            <Window title={t.hero.preview} className="max-w-6xl">
              <TodayScreen data={exampleToday()} embedded />
            </Window>
          </Lift>
        </Reveal>
      </div>
    </Panel>
  );
}

/** Panel three: the plan, plus the four light cards from the reference. */
export function PlanPanel() {
  return (
    <Panel tone="black">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 lg:gap-14">
        <Heading text={t.panels.plan.line} closing={t.panels.plan.closing} align="right" />
        <Reveal delay={0.1}>
          <Lift>
            <div className="glow-brand rounded-3xl">
              <PlannerScreen />
            </div>
          </Lift>
        </Reveal>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {t.cards.map((card, index) => (
            <Reveal key={card.key} delay={index * 0.06} className="flex">
              <li className="group bg-light text-sidebar hover:bg-brand hover:text-primary-foreground flex w-full cursor-default flex-col justify-between gap-8 rounded-2xl p-5 transition-colors duration-300">
                <div className="flex items-start justify-between">
                  <span className="display-caps text-brand group-hover:text-primary-foreground text-2xl transition-colors">{card.title}</span>
                  <span className="text-sidebar/60 group-hover:text-primary-foreground transition-colors">{ICONS[card.key]}</span>
                </div>
                <div className="flex items-end justify-between gap-3">
                  <span className="text-sidebar/70 group-hover:text-primary-foreground/80 text-sm transition-colors">{card.text}</span>
                  <ArrowUpRight className="size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                </div>
              </li>
            </Reveal>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

/** Panel four: the car. */
export function CarPanel() {
  return (
    <Panel tone="dark">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 lg:gap-14">
        <Heading text={t.panels.car.line} />
        <div className="grid gap-6 lg:grid-cols-12">
          <Reveal delay={0.1} className="min-w-0 lg:col-span-6">
            <Lift>
              <div className="glow-brand rounded-3xl">
                <VersionsScreen />
              </div>
            </Lift>
          </Reveal>
          <Reveal delay={0.2} className="min-w-0 lg:col-span-6">
            <Lift>
              <div className="glow-brand rounded-3xl">
                <SpecScreen />
              </div>
            </Lift>
          </Reveal>
        </div>
        <Reveal delay={0.2}>
          <p className="display-caps text-brand-foreground text-2xl sm:text-3xl">{t.panels.car.closing}</p>
        </Reveal>
      </div>
    </Panel>
  );
}

/** Panel five: the white statement, the AI stance in one sentence. */
export function StancePanel() {
  return (
    <Panel id="ai" tone="light">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between gap-16">
        <div className="flex justify-end">
          <WordReveal text={t.ai.line} className="display-caps text-sidebar max-w-[16ch] text-[clamp(2.5rem,6.5vw,6rem)] lg:text-right" />
        </div>
        <Reveal className="max-w-[44ch]">
          <p className="text-2xl leading-snug sm:text-3xl">
            <span className="text-brand">{t.ai.lead}</span> <span className="text-sidebar/60">{t.ai.rest}</span>
          </p>
        </Reveal>
      </div>
    </Panel>
  );
}

/** Panel six: free for teams, as an editorial list. */
export function FreePanel() {
  return (
    <Panel id="sponsors" tone="black">
      <div className="mx-auto grid w-full max-w-7xl flex-1 content-center gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <WordReveal text={t.free.line} className="display-caps text-[clamp(3rem,8vw,7.5rem)]" />
        </div>
        <ul className="flex flex-col lg:col-span-7">
          {t.free.items.map((item, index) => (
            <Reveal key={item.label} delay={index * 0.08}>
              <li className="grid gap-2 border-b py-6 sm:grid-cols-[10rem_1fr] sm:gap-8 sm:py-8">
                <span className="display-caps text-brand-foreground text-2xl sm:text-3xl">{item.label}</span>
                <span className="text-muted-foreground text-lg sm:text-xl">{item.text}</span>
              </li>
            </Reveal>
          ))}
        </ul>
      </div>
    </Panel>
  );
}
