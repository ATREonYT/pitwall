"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { fill, messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.screens.race.lights;
const LIGHTS = 5;
/** The first light a beat after the press, then one a second, as on a real gantry. */
const FIRST_MS = 700;
const EVERY_MS = 1000;
/** All five hold for a random while before going out, so the moment cannot be learnt. */
const HOLD_MS: readonly [number, number] = [200, 3000];
/** Faster than this is a guess, not a reaction: the rule sprint starts use. */
const GUESS_MS = 100;

type Phase = { kind: "idle" } | { kind: "lighting"; on: number } | { kind: "out" } | { kind: "result"; ms: number } | { kind: "jump" } | { kind: "guess"; ms: number };

/**
 * Lights out, for practising the start. Five lights come on a second apart and go out together
 * after a random hold; the time from the lights going out to the press is the reaction. The
 * clock starts in the animation frame that paints the lights off, and the press is timed from
 * the event's own timestamp, so neither React nor a busy page adds to the figure.
 */
export function StartLights({ onGo, who }: { onGo: (ms: number | null) => void; who: string }) {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const timers = useRef<number[]>([]);
  const outAt = useRef<number | null>(null);

  const clear = () => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  };
  useEffect(() => clear, []);

  function start() {
    clear();
    outAt.current = null;
    setPhase({ kind: "lighting", on: 0 });
    for (let light = 1; light <= LIGHTS; light += 1) {
      timers.current.push(window.setTimeout(() => setPhase({ kind: "lighting", on: light }), FIRST_MS + (light - 1) * EVERY_MS));
    }
    const hold = HOLD_MS[0] + Math.random() * (HOLD_MS[1] - HOLD_MS[0]);
    timers.current.push(
      window.setTimeout(() => {
        requestAnimationFrame((frame) => {
          // Paint the lights off in this very frame, and start the clock with it.
          flushSync(() => setPhase({ kind: "out" }));
          outAt.current = frame;
        });
      }, FIRST_MS + (LIGHTS - 1) * EVERY_MS + hold),
    );
  }

  function press(at: number) {
    if (phase.kind === "lighting") {
      clear();
      setPhase({ kind: "jump" });
      onGo(null);
      return;
    }
    if (phase.kind === "out") {
      if (outAt.current === null) return;
      const ms = Math.round(at - outAt.current);
      if (ms < GUESS_MS) {
        setPhase({ kind: "guess", ms });
        onGo(null);
      } else {
        setPhase({ kind: "result", ms });
        onGo(ms);
      }
      return;
    }
    start();
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    press(event.timeStamp);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (event.repeat) return;
    press(event.timeStamp);
  }

  const on = phase.kind === "lighting" ? phase.on : 0;
  const prompt = phase.kind === "idle" ? t.ready : phase.kind === "lighting" || phase.kind === "out" ? t.wait : null;
  const said = phase.kind === "result" ? `${fill(t.result, { ms: phase.ms })}. ${fill(t.resultNote, { name: who })}` : phase.kind === "jump" ? t.jump : phase.kind === "guess" ? t.guess : "";

  return (
    <div className="flex flex-col gap-4">
      <div
        role="button"
        tabIndex={0}
        aria-label={fill(t.label, { on })}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        className="start-lights bg-foreground focus-visible:ring-ring/50 flex cursor-pointer touch-manipulation items-center justify-center gap-[min(3vw,1.25rem)] rounded-2xl px-5 py-6 outline-none select-none focus-visible:ring-4 md:py-8"
      >
        {Array.from({ length: LIGHTS }, (_, index) => (
          <span key={index} className="flex flex-col gap-2 rounded-xl bg-white/[0.06] p-1.5 md:p-2" aria-hidden="true">
            <span className={cn("block size-[min(10vw,3rem)] rounded-full transition-colors duration-75", index < on ? "bg-danger" : "bg-white/10")} />
            <span className={cn("block size-[min(10vw,3rem)] rounded-full transition-colors duration-75", index < on ? "bg-danger" : "bg-white/10")} />
          </span>
        ))}
      </div>

      <div className="flex min-h-14 flex-col items-center justify-center gap-1 text-center">
        {phase.kind === "result" ? (
          <>
            <span className="metric-xl num">{fill(t.result, { ms: phase.ms })}</span>
            <span className="text-muted-foreground text-xs">{fill(t.resultNote, { name: who })}</span>
          </>
        ) : phase.kind === "jump" || phase.kind === "guess" ? (
          <span className="text-danger text-sm font-medium text-pretty">{phase.kind === "jump" ? t.jump : t.guess}</span>
        ) : (
          <span className="text-muted-foreground text-sm">{prompt}</span>
        )}
        {phase.kind === "result" || phase.kind === "jump" || phase.kind === "guess" ? <span className="text-muted-foreground text-xs">{t.again}</span> : null}
        <span className="sr-only" aria-live="polite">
          {said}
        </span>
      </div>
      <p className="text-muted-foreground/80 hidden text-center text-xs [@media(hover:hover)]:block">{t.keyHint}</p>
    </div>
  );
}
