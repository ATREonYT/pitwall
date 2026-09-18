"use client";

import { motion, useReducedMotion } from "motion/react";
import { Item, Stagger } from "@/components/motion/reveal";
import { FlowField } from "@/components/marketing/flow-field";
import { Window } from "@/components/marketing/ui/window";
import { TodayScreen } from "@/components/today/today-screen";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";
import { exampleToday } from "@/lib/today/example";

const t = messages.marketing.hero;

/** Two lines, two buttons, and the product itself. */
export function Hero() {
  const reduced = useReducedMotion();
  return (
    <section className="relative overflow-hidden px-4 pt-36 pb-8 sm:pt-44">
      <div className="absolute inset-0 opacity-70" aria-hidden="true">
        <FlowField density={0.8} />
      </div>
      <div className="hero-fade absolute inset-0" aria-hidden="true" />
      <div className="dot-grid absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-10 text-center">
        <Stagger className="flex flex-col items-center gap-6">
          <Item>
            <span className="label-mono text-brand-foreground">{t.kicker}</span>
          </Item>
          <Item>
            <h1 className="font-display text-[clamp(3rem,9vw,7.5rem)] tracking-[-0.035em]">
              <span className="block">{t.headline}</span>
              <span className="text-signal block">{t.headlineAccent}</span>
            </h1>
          </Item>
          <Item>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" className="rounded-full px-6" asChild>
                <a href={siteConfig.links.beta}>{t.primary}</a>
              </Button>
              <Button size="lg" variant="outline" className="rounded-full px-6" asChild>
                <a href={siteConfig.links.product}>{t.secondary}</a>
              </Button>
            </div>
          </Item>
        </Stagger>
        <motion.div
          className="w-full [perspective:1600px]"
          initial={reduced ? false : { opacity: 0, y: 48, rotateX: 10 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.35 }}
        >
          <Window title={t.preview} className="mx-auto max-w-5xl text-left">
            <TodayScreen data={exampleToday()} embedded />
          </Window>
        </motion.div>
      </div>
    </section>
  );
}
