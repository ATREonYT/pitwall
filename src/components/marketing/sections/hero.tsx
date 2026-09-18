"use client";

import { motion, useReducedMotion } from "motion/react";
import { Ribbon } from "@/components/marketing/ribbon";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { messages } from "@/lib/messages";

const t = messages.marketing.hero;
const EASE = [0.22, 1, 0.36, 1] as const;

/** Full-viewport black panel: the ribbon, two lines, one button, one caption. */
export function Hero() {
  const reduced = useReducedMotion();
  return (
    <section className="hero-exit relative px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="bg-sidebar border-sidebar-border relative flex min-h-[calc(100svh-1rem)] flex-col justify-between overflow-hidden rounded-[32px] border px-6 pt-28 pb-8 sm:px-10 sm:pb-10 lg:px-14">
        <div className="absolute inset-0" aria-hidden="true">
          <Ribbon />
        </div>
        <div className="from-sidebar/70 via-sidebar/10 absolute inset-0 bg-linear-to-t to-transparent" aria-hidden="true" />
        <div className="grain absolute inset-0" aria-hidden="true" />
        <motion.div
          className="relative flex flex-col gap-8"
          initial={reduced ? false : "hidden"}
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.2 } } }}
        >
          <motion.h1 className="display-caps text-[clamp(3.25rem,10vw,9.5rem)]" variants={{ hidden: {}, show: {} }}>
            {[t.headline, t.headlineAccent].map((line) => (
              <span key={line} className="block overflow-hidden pb-[0.06em]">
                <motion.span className="block" variants={{ hidden: { y: "105%" }, show: { y: 0, transition: { duration: 0.95, ease: EASE } } }}>
                  {line}
                </motion.span>
              </span>
            ))}
          </motion.h1>
          <motion.div variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } } }}>
            <Button size="lg" className="rounded-full px-7" asChild>
              <a href={siteConfig.links.beta}>{t.primary}</a>
            </Button>
          </motion.div>
        </motion.div>
        <motion.p
          className="label-mono text-muted-foreground relative"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.8 }}
        >
          {t.caption}
        </motion.p>
      </div>
    </section>
  );
}
