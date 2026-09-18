"use client";

import { motion, useReducedMotion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";

/**
 * A bar that draws itself from the left the first time it is seen. Wraps the fill, never the track,
 * so the empty part is there from the start and nothing jumps.
 */
export function Grow({ children, delay = 0, className, style }: { children?: ReactNode; delay?: number; className?: string; style?: CSSProperties }) {
  const reduced = useReducedMotion();
  if (reduced)
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  return (
    <motion.div
      className={className}
      style={{ ...style, transformOrigin: "left center" }}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.85, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
