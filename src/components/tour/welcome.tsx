"use client";

import { motion, useReducedMotion } from "motion/react";
import { Compass } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { messages } from "@/lib/messages";
import { useTour } from "@/lib/tour";
import { usePreviewMode } from "@/lib/workspace-navigation";

const w = messages.tour.welcome;

/**
 * The invitation, once: a quiet card at the top of Today rather than a dialog in the way. It
 * goes when the tour is taken or declined, and Help brings the tour back.
 */
export function TourWelcome() {
  const ready = useTour((state) => state.ready);
  const seen = useTour((state) => state.seen);
  const active = useTour((state) => state.active);
  const hydrate = useTour((state) => state.hydrate);
  const start = useTour((state) => state.start);
  const dismiss = useTour((state) => state.dismiss);
  const reduced = useReducedMotion();
  // The sample team is six weeks in; a real team's workspace starts empty.
  const preview = usePreviewMode();
  useEffect(() => hydrate(), [hydrate]);
  if (!ready || seen || active) return null;
  return (
    <motion.section
      aria-labelledby="tour-welcome-title"
      className="tour-welcome"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
    >
      <span className="tour-welcome-mark" aria-hidden="true">
        <Compass className="size-4" />
      </span>
      <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
        <h2 id="tour-welcome-title" className="text-sm font-semibold tracking-[-0.01em]">
          {w.title}
        </h2>
        <p className="text-muted-foreground text-[0.8125rem] leading-relaxed text-pretty">{preview ? w.body : w.bodyTeam}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button size="sm" onClick={start}>
          {w.start}
        </Button>
        <Button variant="ghost" size="sm" onClick={dismiss}>
          {w.later}
        </Button>
      </div>
    </motion.section>
  );
}
