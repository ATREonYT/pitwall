"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * Reveals a block once, the first time it scrolls into view. Anything already on screen when the
 * page opens is left alone, and without script nothing is ever hidden: the element only waits
 * after this has run and found it below the fold. CSS does the moving (`[data-reveal]` in
 * stage.css), so a reveal costs one attribute change.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!("IntersectionObserver" in window) || node.getBoundingClientRect().top < window.innerHeight * 0.92) {
      node.dataset.reveal = "shown";
      return;
    }
    node.dataset.reveal = "waiting";
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        node.dataset.reveal = "shown";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return ref;
}

/** A heading set line by line, each line rising out of its own mask; `--i` staggers them. */
export function Lines({ lines, start = 0 }: { lines: readonly string[]; start?: number }) {
  return (
    <>
      {lines.map((line, i) => (
        <span key={line} className="line">
          {/* The space keeps the lines apart for screen readers and copied text; on screen each line is its own block. */}
          <span style={{ "--i": start + i } as React.CSSProperties}>{line}</span>
          {i < lines.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

/**
 * A paragraph that fills in word by word as it scrolls up the screen, so the eye is pulled along
 * the sentence at reading pace. Every word is readable from the start; with reduced motion the
 * stylesheet simply shows them all full (`.fill-text` in stage.css), which keeps the server's HTML
 * and the browser's first render the same.
 */
export function FillText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.88", "end 0.5"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className={className ? `fill-text ${className}` : "fill-text"}>
      {words.map((word, i) => (
        <Word key={`${word}-${i}`} progress={scrollYProgress} from={i / words.length} to={(i + 1) / words.length}>
          {word}
        </Word>
      ))}
    </p>
  );
}

function Word({ progress, from, to, children }: { progress: MotionValue<number>; from: number; to: number; children: string }) {
  const opacity = useTransform(progress, [from, to], [0.28, 1]);
  return (
    <>
      <motion.span style={{ opacity }}>{children}</motion.span>{" "}
    </>
  );
}

/**
 * A whole number that counts up once, the first time it scrolls into view: under a second, slowing
 * as it lands. The server's HTML, anyone who asked for less motion, and a figure already on screen
 * when the page opens all get the number itself, and screen readers hear it once rather than
 * every step.
 */
export function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const node = ref.current;
    if (!node || reduce !== false || !("IntersectionObserver" in window)) return;
    if (node.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    setShown(0);
    let frame = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (time: number) => {
          const k = Math.min(1, (time - start) / 900);
          setShown(Math.round(value * (1 - (1 - k) ** 4)));
          if (k < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      setShown(value);
    };
  }, [value, reduce]);
  return (
    <>
      <span ref={ref} aria-hidden="true">
        {shown.toLocaleString("en-GB")}
      </span>
      <span className="sr-only">{value.toLocaleString("en-GB")}</span>
    </>
  );
}
