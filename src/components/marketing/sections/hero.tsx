"use client";

import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Ribbon } from "@/components/marketing/ribbon";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";

const t = messages.marketing.hero;
const EASE = [0.22, 1, 0.36, 1] as const;

/** The opening frame: a chrome sweep, two lines, one button. */
export function Hero() {
  const reduced = useReducedMotion();
  return (
    <section className="hero-exit relative px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="bg-sidebar border-sidebar-border relative flex min-h-[calc(100svh-1rem)] flex-col justify-between overflow-hidden rounded-[28px] border px-6 pt-28 pb-8 sm:px-10 sm:pb-10 lg:px-16">
        <div className="absolute inset-0" aria-hidden="true">
          <Ribbon />
        </div>
        <motion.div
          className="relative flex flex-col gap-10"
          initial={reduced ? false : "hidden"}
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } } }}
        >
          <motion.p className="label-mono text-muted-foreground flex items-center gap-2.5" variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.6 } } }}>
            <span className="bg-brand size-1.5 rounded-full" aria-hidden="true" />
            {t.kicker}
          </motion.p>
          <motion.h1 className="display-caps max-w-[19ch] text-[clamp(3rem,8.4vw,7.5rem)]" variants={{ hidden: {}, show: {} }}>
            {[t.headline, t.headlineAccent].map((line, index) => (
              <span key={line} className="block overflow-hidden pb-[0.04em]">
                <motion.span className={index === 1 ? "text-brand-foreground block" : "block"} variants={{ hidden: { y: "105%" }, show: { y: 0, transition: { duration: 0.9, ease: EASE } } }}>
                  {line}
                </motion.span>
              </span>
            ))}
          </motion.h1>
          <motion.div variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }}>
            <Button size="lg" className="h-13 gap-3 rounded-full pr-2 pl-7 text-[15px]" asChild>
              <a href={siteConfig.links.beta}>
                {t.primary}
                <span className="bg-primary-foreground/15 flex size-9 items-center justify-center rounded-full">
                  <ArrowUpRight className="size-4" />
                </span>
              </a>
            </Button>
          </motion.div>
        </motion.div>
        <motion.div
          className="relative flex items-end justify-between gap-4"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.7 }}
        >
          <p className="label-mono text-muted-foreground">{t.caption}</p>
          <p className="label-mono text-muted-foreground/70 hidden sm:block">{t.corner}</p>
        </motion.div>
      </div>
    </section>
  );
}
