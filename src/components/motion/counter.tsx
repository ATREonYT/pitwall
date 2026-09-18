"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * Counts up to `value` the first time it scrolls into view. The server and the first client render
 * both show the final value, so hydration matches; the count starts once the browser takes over.
 */
export function Counter({ value, className, format = (n: number) => String(n) }: { value: number; className?: string; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const started = useRef(false);

  useEffect(() => {
    if (!inView || reduced || started.current) return;
    started.current = true;
    const controls = animate(0, value, { duration: 1, ease: [0.22, 1, 0.36, 1], onUpdate: (latest) => setShown(latest) });
    return () => controls.stop();
  }, [inView, value, reduced]);

  return (
    <span ref={ref} className={className}>
      {format(shown)}
    </span>
  );
}
