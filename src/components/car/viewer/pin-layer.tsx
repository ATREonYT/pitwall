"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { CarScene } from "@/components/car/viewer/scene";
import { fill, messages } from "@/lib/messages";
import type { Comment, Id } from "@/lib/season/types";
import { cn } from "@/lib/utils";

const t = messages.screens.car.viewer.pins;

export interface PinMark {
  id: Id;
  n: number;
  pin: NonNullable<Comment["pin"]>;
  /** The first words of the thread, for the pin's name. */
  text: string;
}

/**
 * The numbered pins of the comments on the car, laid over it and moved with it every frame, so a
 * pin stays on its point as the car turns. A pin on the far side of the car is dimmed rather than
 * hidden, so it can still be found; one out of the picture is not shown. The point picked for a
 * new comment is drawn too, waiting for its words.
 */
export function PinLayer({ scene, ready, pins, pending, focus, onPick }: { scene: RefObject<CarScene | null>; ready: boolean; pins: PinMark[]; pending: Comment["pin"]; focus: Id | null; onPick: (id: Id) => void }) {
  const marks = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    const current = scene.current;
    if (!current || !ready) return;
    const all = [...pins.map((mark) => ({ key: mark.id, pin: mark.pin })), ...(pending ? [{ key: "pending", pin: pending }] : [])];
    current.onFrame = () => {
      for (const { key, pin } of all) {
        const element = marks.current.get(key);
        if (!element) continue;
        const at = current.project(pin.point, pin.normal);
        element.style.transform = `translate(${at.x}px, ${at.y}px) translate(-2px, calc(-100% + 2px))`;
        element.style.visibility = at.inside ? "visible" : "hidden";
        element.style.opacity = at.facing ? "1" : "0.35";
      }
    };
    return () => {
      current.onFrame = () => {};
    };
  }, [scene, ready, pins, pending]);

  if (!ready) return null;
  const hold = (key: string) => (element: HTMLElement | null) => {
    if (element) marks.current.set(key, element);
    else marks.current.delete(key);
  };

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-label={t.layer} role="group">
      {pins.map((mark) => (
        <button
          key={mark.id}
          ref={hold(mark.id)}
          type="button"
          onClick={() => onPick(mark.id)}
          aria-label={fill(t.open, { n: mark.n, text: mark.text })}
          style={{ visibility: "hidden" }}
          className={cn(
            "pin-mark pointer-events-auto absolute top-0 left-0 flex size-7 items-center justify-center rounded-full rounded-bl-none border-2 border-white text-xs font-semibold text-white shadow-md transition-[opacity,box-shadow] duration-150 will-change-transform",
            focus === mark.id ? "bg-cobalt ring-cobalt/30 ring-4" : "bg-cobalt/90 hover:bg-cobalt",
          )}
        >
          {mark.n}
        </button>
      ))}
      {pending ? (
        <span ref={hold("pending")} style={{ visibility: "hidden" }} className="pin-mark bg-cobalt/60 absolute top-0 left-0 flex size-7 animate-pulse items-center justify-center rounded-full rounded-bl-none border-2 border-dashed border-white text-xs font-semibold text-white shadow-md motion-reduce:animate-none" aria-hidden="true">
          +
        </span>
      ) : null}
    </div>
  );
}
