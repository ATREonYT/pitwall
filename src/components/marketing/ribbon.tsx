"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * The hero visual: a glossy ribbon of light in the brand blues, drawn as layered SVG strokes
 * with a glow underneath. It breathes slowly; still under reduced motion.
 */
const PATH_A = "M-260 700 C 200 640, 420 120, 880 250 S 1500 760, 1960 420";
const PATH_B = "M-260 560 C 260 520, 520 60, 980 220 S 1520 700, 1960 300";
const PATH_C = "M-260 660 C 240 600, 460 180, 900 300 S 1480 720, 1960 380";

export function Ribbon({ className, id = "ribbon" }: { className?: string; id?: string }) {
  const reduced = useReducedMotion();
  const g1 = `${id}-g1`, g2 = `${id}-g2`, glow = `${id}-glow`, soft = `${id}-soft`;
  return (
    <motion.svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={cn("h-full w-full", className)}
      animate={reduced ? undefined : { rotate: [0, 1.2, 0], scale: [1, 1.04, 1], y: [0, -14, 0] }}
      transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
    >
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: "var(--ribbon-1)" }} />
          <stop offset="0.35" style={{ stopColor: "var(--ribbon-2)" }} />
          <stop offset="0.6" style={{ stopColor: "var(--ribbon-3)" }} />
          <stop offset="0.8" style={{ stopColor: "var(--ribbon-5)" }} />
          <stop offset="1" style={{ stopColor: "var(--ribbon-1)" }} />
        </linearGradient>
        <linearGradient id={g2} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: "var(--ribbon-2)", stopOpacity: 0 }} />
          <stop offset="0.45" style={{ stopColor: "var(--ribbon-4)" }} />
          <stop offset="0.7" style={{ stopColor: "var(--ribbon-3)" }} />
          <stop offset="1" style={{ stopColor: "var(--ribbon-2)", stopOpacity: 0 }} />
        </linearGradient>
        <filter id={glow} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="48" />
        </filter>
        <filter id={soft} x="-10%" y="-30%" width="120%" height="160%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
      </defs>
      <g filter={`url(#${glow})`} opacity="0.6">
        <path d={PATH_A} fill="none" stroke={`url(#${g1})`} strokeWidth="180" strokeLinecap="round" />
      </g>
      <g filter={`url(#${soft})`}>
        <path d={PATH_A} fill="none" stroke={`url(#${g1})`} strokeWidth="130" strokeLinecap="round" opacity="0.95" />
        <path d={PATH_C} fill="none" stroke={`url(#${g2})`} strokeWidth="46" strokeLinecap="round" opacity="0.8" style={{ mixBlendMode: "screen" }} />
        <path d={PATH_B} fill="none" stroke={`url(#${g2})`} strokeWidth="6" strokeLinecap="round" opacity="0.7" style={{ mixBlendMode: "screen" }} />
      </g>
    </motion.svg>
  );
}
