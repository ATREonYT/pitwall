"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/** A headline that arrives word by word the first time it scrolls into view. */
export function WordReveal({ text, as: Tag = "h2", className, delay = 0 }: { text: string; as?: "h1" | "h2" | "p" | "span"; className?: string; delay?: number }) {
  const reduced = useReducedMotion();
  const words = text.split(" ");
  const MotionTag = motion.create(Tag);
  return (
    <MotionTag
      className={cn(className)}
      initial={reduced ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: delay } } }}
    >
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span className="inline-block" variants={{ hidden: { y: "110%", opacity: 0 }, show: { y: 0, opacity: 1, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } } }}>
            {word}
          </motion.span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </MotionTag>
  );
}
