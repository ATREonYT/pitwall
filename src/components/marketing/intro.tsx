"use client";

import { useEffect, useState } from "react";
import { Mark } from "@/components/ui/wordmark";
import { messages } from "@/lib/messages";

const KEY = "pw-intro";

/** One-second splash on the first visit of a session. CSS-timed; hidden under reduced motion. */
export function Intro() {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(KEY)) setSeen(true);
      else window.sessionStorage.setItem(KEY, "1");
    } catch {
      /* private mode: show it once and move on */
    }
  }, []);
  if (seen) return null;
  return (
    <div className="intro bg-sidebar pointer-events-none fixed inset-0 z-[100] flex items-center justify-center" aria-hidden="true">
      <div className="intro-mark flex items-center gap-4">
        <Mark className="text-brand size-10 sm:size-14" />
        <span className="display-caps text-4xl sm:text-6xl">{messages.app.name}</span>
      </div>
    </div>
  );
}
