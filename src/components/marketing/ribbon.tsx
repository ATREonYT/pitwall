"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * The hero visual: a chrome band sweeping across the frame. Crisp gradients and one specular edge,
 * no blur and no bloom, so it reads as a machined surface rather than a light leak. It drifts
 * slowly; it holds still under reduced motion.
 */
const BAND = "M120 1060 C 640 1000, 900 420, 1340 300 S 1860 200, 2040 60";
const BAND_INNER = "M180 1160 C 700 1090, 980 520, 1400 410 S 1900 320, 2060 200";
const EDGE = "M126 986 C 646 928, 906 358, 1346 240 S 1866 142, 2046 4";

export function Ribbon({ className, id = "chrome", paused = false }: { className?: string; id?: string; paused?: boolean }) {
  const reduced = useReducedMotion();
  const face = `${id}-face`;
  const inner = `${id}-inner`;
  const edge = `${id}-edge`;
  const shade = `${id}-shade`;
  return (
    <motion.svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={cn("h-full w-full", className)}
      animate={reduced || paused ? { y: 0, rotate: 0 } : { y: [0, -10, 0], rotate: [0, 0.35, 0] }}
      transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
    >
      <defs>
        <linearGradient id={face} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#0C1322" />
          <stop offset="0.22" stopColor="#1B3054" />
          <stop offset="0.38" stopColor="#3D6AC4" />
          <stop offset="0.52" stopColor="#BBD2FF" />
          <stop offset="0.58" stopColor="#FFFFFF" />
          <stop offset="0.66" stopColor="#8FB3FF" />
          <stop offset="0.82" stopColor="#24365C" />
          <stop offset="1" stopColor="#0B0F17" />
        </linearGradient>
        <linearGradient id={inner} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#0B0F17" />
          <stop offset="0.35" stopColor="#1C2E55" />
          <stop offset="0.55" stopColor="#5B8DEF" />
          <stop offset="0.72" stopColor="#152342" />
          <stop offset="1" stopColor="#0B0F17" />
        </linearGradient>
        <linearGradient id={edge} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0.15" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="0.9" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={shade} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0B0F17" stopOpacity="0" />
          <stop offset="1" stopColor="#0B0F17" stopOpacity="0.75" />
        </linearGradient>
      </defs>
      <path d={BAND} fill="none" stroke={`url(#${face})`} strokeWidth="260" strokeLinecap="round" />
      <path d={BAND_INNER} fill="none" stroke={`url(#${inner})`} strokeWidth="120" strokeLinecap="round" opacity="0.75" />
      <path d={EDGE} fill="none" stroke={`url(#${edge})`} strokeWidth="1.5" strokeLinecap="round" />
      <rect x="0" y="0" width="1600" height="900" fill={`url(#${shade})`} />
    </motion.svg>
  );
}
