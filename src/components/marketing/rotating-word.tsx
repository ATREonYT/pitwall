"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Cycles through words with a masked rise. Screen readers get the whole list once. */
export function RotatingWord({ words, interval = 2400, className }: { words: string[]; interval?: number; className?: string }) {
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    if (words.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setAnimate(true);
    const id = window.setInterval(() => setIndex((current) => (current + 1) % words.length), interval);
    return () => window.clearInterval(id);
  }, [words.length, interval]);

  return (
    <span className={cn("relative inline-block overflow-hidden align-bottom", className)}>
      <span className="sr-only">{words.join(", ")}</span>
      <span key={index} aria-hidden="true" className={cn("inline-block", animate && "animate-rise")}>
        {words[index]}
      </span>
    </span>
  );
}
