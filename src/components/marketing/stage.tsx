"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionStyle, type MotionValue } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { HeroCar, HeroView } from "@/components/marketing/hero-car";
import { keepStill } from "@/lib/car/light";
import { Lines } from "@/components/marketing/motion";
import { RACE_CAR } from "@/lib/car/race-dims";
import { fill, messages } from "@/lib/messages";
import type { StudioFrame, StudioPose } from "@/lib/car/studio";

const t = messages.site;

/** The pose the poster is rendered at (`pnpm site:graphics`), so the live car takes over invisibly. */
export const STAGE_POSE: StudioPose = { yaw: 38, pitch: 14, zoom: 1 };
/** Where a full scroll through the stage leaves it: past the side, looking at the back, and closer. */
const END_POSE: StudioPose = { yaw: -148, pitch: 9, zoom: 0.84 };
/** On a phone the words have gone by the end of the turn and the car has the screen to itself, so it comes closer still. */
const END_POSE_NARROW: StudioPose = { ...END_POSE, zoom: 0.78 };
/** How far the car drives, in millimetres, while a scroll turns it all the way round: about three and a half of its lengths. */
const TRAVEL = 720;

/** Slow in, slow out: the car starts turning gently and settles rather than stopping dead. */
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

function poseAt(turn: number, tiltX: number, tiltY: number, end: StudioPose): StudioPose {
  const k = easeInOut(clamp(turn));
  return {
    yaw: STAGE_POSE.yaw + (end.yaw - STAGE_POSE.yaw) * k + tiltX * 7,
    pitch: STAGE_POSE.pitch + (end.pitch - STAGE_POSE.pitch) * k - tiltY * 4,
    zoom: STAGE_POSE.zoom! + (end.zoom! - STAGE_POSE.zoom!) * k,
  };
}

/** A scroll value handed to CSS as a custom property, which the element's own styles turn into motion. */
const cssVar = (name: `--${string}`, value: MotionValue<number>) => ({ [name]: value }) as unknown as MotionStyle;

/** Runs once the browser has a quiet moment, or soon anyway; returns how to call it off. */
function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: 1800 });
    return () => window.cancelIdleCallback(id);
  }
  const id = globalThis.setTimeout(run, 400);
  return () => globalThis.clearTimeout(id);
}

/** What says someone is there and about to look: a scroll, the pointer, a touch, a key. */
const SIGNS = ["pointerdown", "pointermove", "touchstart", "wheel", "scroll", "keydown"] as const;
/** How long a page with nobody moving waits before fetching the live car anyway. */
const QUIET_MS = 3_000;

/**
 * Fetches the live car at the first sign of someone looking, or once the page has sat quiet for a
 * few seconds and the browser is idle, whichever comes first. The still covers the wait either way,
 * and a reader who leaves within those seconds never downloads the car at all.
 */
function whenWanted(run: () => void): () => void {
  let done = false;
  let stopIdle: (() => void) | null = null;
  const go = () => {
    if (done) return;
    done = true;
    stop();
    run();
  };
  const quiet = globalThis.setTimeout(() => {
    stopIdle = whenIdle(go);
  }, QUIET_MS);
  function stop() {
    for (const sign of SIGNS) window.removeEventListener(sign, go);
    globalThis.clearTimeout(quiet);
    stopIdle?.();
  }
  for (const sign of SIGNS) window.addEventListener(sign, go, { passive: true });
  return () => {
    done = true;
    stop();
  };
}

function canDraw(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * The front of the site: a dark stage held in place while the page scrolls, with the sample team's
 * car on it. The car rolls in once as the headline rises. Scrolling then drives it: it turns from
 * the front three-quarter past its side to the back, and the track under it rolls back as it goes,
 * while the headline steps aside; then whatever is passed as children slides up over the stage,
 * which sinks back a little as it is covered. A rendered poster stands in until the live car is
 * ready, and stays for anyone who asked for less motion or whose browser cannot draw it.
 *
 * The live car draws on a canvas the size of the stage, framed in the poster's box, so its light
 * and its track run out softly instead of stopping at the box's edge. Nothing draws while nothing
 * moves.
 */
export function Stage({ children }: { children: React.ReactNode }) {
  const turnRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const [live, setLive] = useState(false);
  const [gone, setGone] = useState(false);

  const { scrollYProgress: turn } = useScroll({ target: turnRef, offset: ["start end", "end end"] });
  const { scrollYProgress: covered } = useScroll({ target: coverRef, offset: ["start end", "start start"] });
  const sink = useTransform(covered, [0.3, 1], [0, 1]);
  const dim = useTransform(covered, [0.3, 1], [0, 0.6]);
  const target = useRef({ turn: 0, x: 0, y: 0 });
  const kick = useRef<() => void>(() => {});

  const hidden = useRef(false);
  useMotionValueEvent(turn, "change", (value) => {
    target.current.turn = value;
    setGone(value > 0.3);
    kick.current();
  });
  // Once the next panel covers the stage there is nothing to draw for.
  useMotionValueEvent(covered, "change", (value) => {
    hidden.current = value > 0.98;
    if (!hidden.current) kick.current();
  });

  useEffect(() => {
    // Data saver, a slow connection or a small device keeps the still: it is the whole car to look at.
    if (reduce !== false || !canDraw() || keepStill()) return;
    const stage = stageRef.current;
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!stage || !box || !canvas) return;
    let car: HeroCar | null = null;
    let frame = 0;
    let visible = true;
    let cancelled = false;
    const now = { turn: target.current.turn, x: 0, y: 0, lit: 0 };
    let last = performance.now();
    const wide = window.matchMedia("(min-width: 768px)");
    const end = () => (wide.matches ? END_POSE : END_POSE_NARROW);

    // The poster's box moves with the scroll by --car-dx and --car-dy of its own size (stage.css);
    // the live car follows the same path, at the eased turn rather than the raw one.
    const move = { dx: 0, dy: 0 };
    const measure = () => {
      const style = getComputedStyle(box);
      move.dx = Number.parseFloat(style.getPropertyValue("--car-dx")) || 0;
      move.dy = Number.parseFloat(style.getPropertyValue("--car-dy")) || 0;
    };
    const frameAt = (turn: number): StudioFrame => ({
      x: box.offsetLeft + move.dx * box.offsetWidth * turn,
      y: box.offsetTop + move.dy * box.offsetHeight * turn,
      width: box.offsetWidth,
      height: box.offsetHeight,
    });
    const view = (): HeroView => ({ pose: poseAt(now.turn, now.x, now.y, end()), frame: frameAt(now.turn), travel: now.turn * TRAVEL, lit: now.lit });

    const step = (time: number) => {
      frame = 0;
      if (!car || hidden.current || !visible) return;
      // Ease towards where the scroll and the pointer say, at the same rate whatever the frame rate.
      const frames = Math.min(4, (time - last) / 16.7);
      const k = 1 - Math.pow(1 - 0.16, frames);
      last = time;
      const goal = target.current;
      // A jump (a link, the End key) lands at once; only a scroll is worth easing after.
      if (Math.abs(goal.turn - now.turn) > 0.35) now.turn = goal.turn;
      now.turn += (goal.turn - now.turn) * k;
      now.x += (goal.x - now.x) * k;
      now.y += (goal.y - now.y) * k;
      // The track's light comes up once, more slowly than anything follows the reader.
      now.lit += (1 - now.lit) * (1 - Math.pow(1 - 0.055, frames));
      if (1 - now.lit < 1e-3) now.lit = 1;
      car.draw(view());
      const settled = Math.abs(goal.turn - now.turn) < 1e-4 && Math.abs(goal.x - now.x) < 1e-4 && Math.abs(goal.y - now.y) < 1e-4 && now.lit === 1;
      if (!settled) frame = requestAnimationFrame(step);
    };
    kick.current = () => {
      if (!frame && visible && !hidden.current && car) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    };

    // The pointer leans the car a few degrees, on screens with a pointer that can hover.
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onMove = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      target.current.x = (event.clientX - rect.left) / rect.width - 0.5;
      target.current.y = (event.clientY - rect.top) / rect.height - 0.5;
      kick.current();
    };
    const onLeave = () => {
      target.current.x = 0;
      target.current.y = 0;
      kick.current();
    };
    if (fine) {
      stage.addEventListener("pointermove", onMove);
      stage.addEventListener("pointerleave", onLeave);
    }

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (visible) kick.current();
    });
    seen.observe(stage);
    const sized = new ResizeObserver(() => {
      if (!car) return;
      measure();
      car.resize(stage.clientWidth, stage.clientHeight);
      car.draw(view());
    });

    // After the page has settled, so three and the car never compete with the first paint, and
    // never before the poster has rolled in (stage.css, `car-arrive`), so the swap happens with the
    // car at rest. An arrival already over has no animation left to wait for.
    const arrived = () => Promise.all((box.firstElementChild?.getAnimations() ?? []).map((animation) => animation.finished.catch(() => undefined)));
    let starting = false;
    const start = () => {
      if (starting || cancelled) return;
      starting = true;
      void import("@/components/marketing/hero-car")
        .then(async ({ createHeroCar }) => {
          if (cancelled) return;
          const made = await createHeroCar(canvas);
          if (cancelled) {
            made.dispose();
            return;
          }
          await arrived();
          if (cancelled) {
            made.dispose();
            return;
          }
          car = made;
          measure();
          car.resize(stage.clientWidth, stage.clientHeight);
          car.draw(view());
          sized.observe(stage);
          // On a phone the car's box is sized by the space under the words, which can change on its own.
          sized.observe(box);
          requestAnimationFrame(() => {
            if (cancelled) return;
            setLive(true);
            kick.current();
          });
        })
        // A card that cannot hold the car leaves the poster where it is.
        .catch(() => undefined)
        .finally(() => {
          starting = false;
        });
    };
    const stopWaiting = whenWanted(start);

    // A graphics card can drop the page's drawing context: a laptop switching cards, a phone short
    // of memory, a tab left alone. The poster comes straight back instead of an empty or unlit stage,
    // and once the context returns the car is built again from nothing, reflections and livery
    // included, because everything the card held has gone with it.
    const onLost = (event: Event) => {
      event.preventDefault();
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      sized.disconnect();
      car?.dispose();
      car = null;
      setLive(false);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", start);

    return () => {
      cancelled = true;
      stopWaiting();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", start);
      if (frame) cancelAnimationFrame(frame);
      kick.current = () => {};
      seen.disconnect();
      sized.disconnect();
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      car?.dispose();
    };
  }, [reduce]);

  const size = fill(t.stage.size, { length: RACE_CAR.length, width: RACE_CAR.width, height: RACE_CAR.height });
  return (
    <div className="stage-track">
      <div className="stage-pin">
        <motion.div ref={stageRef} className="stage" data-live={live} style={cssVar("--sink", sink)}>
          <div className="stage-glow" aria-hidden="true" />
          <div className="stage-grid" aria-hidden="true" />
          <motion.svg className="stage-trails" viewBox="0 0 1600 1000" preserveAspectRatio="none" aria-hidden="true" style={cssVar("--p", turn)}>
            <defs>
              <linearGradient id="trail-cobalt" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#2b4cff" stopOpacity="0" />
                <stop offset="0.45" stopColor="#2b4cff" stopOpacity="0.9" />
                <stop offset="0.8" stopColor="#cdd6ff" stopOpacity="0.9" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="trail-signal" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#ff5a1f" stopOpacity="0" />
                <stop offset="0.55" stopColor="#ff5a1f" stopOpacity="0.85" />
                <stop offset="1" stopColor="#ffb08f" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g className="stage-trail stage-trail-1">
              <path d="M-80 860 C 380 820, 760 700, 1680 640" stroke="url(#trail-cobalt)" strokeWidth="14" opacity="0.18" pathLength={1} />
              <path d="M-80 860 C 380 820, 760 700, 1680 640" stroke="url(#trail-cobalt)" strokeWidth="2.2" pathLength={1} />
            </g>
            <g className="stage-trail stage-trail-2">
              <path d="M-80 800 C 420 770, 820 650, 1680 590" stroke="url(#trail-signal)" strokeWidth="1.4" pathLength={1} />
            </g>
            <g className="stage-trail stage-trail-3">
              <path d="M-80 930 C 460 900, 900 800, 1680 730" stroke="url(#trail-cobalt)" strokeWidth="1" opacity="0.55" pathLength={1} />
            </g>
          </motion.svg>

          <motion.div ref={boxRef} className="stage-car" style={cssVar("--p", turn)}>
            <div className="stage-car-in">
              {/* The car at the pose the live one starts in, rendered from the same model by `pnpm site:graphics`. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/site/stage-car.webp" alt={t.hero.alt} width={1600} height={1000} fetchPriority="high" />
            </div>
          </motion.div>
          <canvas ref={canvasRef} className="stage-canvas" aria-hidden="true" />

          <motion.div className="stage-copy" data-gone={gone} style={cssVar("--p", turn)}>
            <span className="stage-eyebrow">{t.stage.eyebrow}</span>
            <h1>
              <Lines lines={t.hero.lines} />
            </h1>
            <p>{t.hero.lead}</p>
            <div className="stage-cta">
              <Link href="/preview" className="stage-button stage-button-primary" tabIndex={gone ? -1 : undefined}>
                {t.hero.primary}
                <span className="stage-button-icon" aria-hidden="true">
                  <ArrowRight size={15} strokeWidth={1.75} />
                </span>
              </Link>
              <a href="#beta" className="stage-button stage-button-ghost" tabIndex={gone ? -1 : undefined}>
                {t.hero.secondary}
              </a>
            </div>
          </motion.div>

          <div className="stage-hud" aria-hidden="true">
            <span>{t.stage.car}</span>
            <span>{size}</span>
          </div>
          <motion.p className="stage-cue" aria-hidden="true" style={cssVar("--p", turn)}>
            {t.stage.cue}
            <ChevronDown size={14} strokeWidth={1.75} />
          </motion.p>
          <motion.div className="stage-dim" aria-hidden="true" style={{ opacity: dim }} />
        </motion.div>
      </div>
      <div ref={turnRef} className="stage-turn" aria-hidden="true" />
      <div ref={coverRef} className="stage-cover">
        {children}
      </div>
    </div>
  );
}
