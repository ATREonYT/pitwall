"use client";

import { Info } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { messages } from "@/lib/messages";
import { useTour } from "@/lib/tour";
import { cn } from "@/lib/utils";

/** Where the tips someone has read are remembered, per browser. */
const TIPS_KEY = "pitwall.tips";
/** Set once a tip has opened by itself in this visit: one a visit is plenty. */
const SHOWN_KEY = "pitwall.tips.shown";
/** The tip showing itself right now, so two never open over each other. */
let showing: string | null = null;

function readTips(): string[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(TIPS_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((entry): entry is string => typeof entry === "string") : [];
  } catch {
    return [];
  }
}

function shownThisVisit(): boolean {
  try {
    return window.sessionStorage.getItem(SHOWN_KEY) === "1";
  } catch {
    return false;
  }
}

function markShown() {
  try {
    window.sessionStorage.setItem(SHOWN_KEY, "1");
  } catch {
    // Then the limit holds for this page only.
  }
}

function markRead(id: string) {
  try {
    const read = readTips();
    if (!read.includes(id)) window.localStorage.setItem(TIPS_KEY, JSON.stringify([...read, id]));
  } catch {
    // Read for this visit only.
  }
}

/**
 * An explanation that waits behind an information icon instead of standing over the work. The
 * one that matters most on a screen is `auto`: the first time someone opens that screen it shows
 * itself, once, beside the thing it explains, and "Got it" puts it away for good in this browser.
 * The rest wait to be asked, and every icon brings its note back whenever it is wanted. Never
 * during the tour, never two at once, and never more than one by itself in a visit.
 */
export function InfoTip({ id, title, label, auto = false, heading = true, children, align = "start", className }: { id: string; title: string; /** The icon's name for a screen reader, when the title alone would not say what it is about. */ label?: string; auto?: boolean; /** Off when the title already sits beside the mark, as a section's does. */ heading?: boolean; children: ReactNode; align?: "start" | "center" | "end"; className?: string }) {
  const [open, setOpen] = useState(false);
  const touring = useTour((state) => state.active);
  const mark = useRef<HTMLButtonElement>(null);
  // Opened by itself rather than by a press: then it must not take the focus from wherever it is.
  const unasked = useRef(false);

  useEffect(() => {
    if (!auto || touring || shownThisVisit() || readTips().includes(id)) return;
    // After the screen has settled, so the tip lands beside something that has stopped moving.
    const timer = window.setTimeout(() => {
      // Only beside something in sight: a note that opens down the page is one nobody sees.
      const place = mark.current?.getBoundingClientRect();
      if (showing || shownThisVisit() || !place || place.top < 0 || place.bottom > window.innerHeight) return;
      showing = id;
      markShown();
      unasked.current = true;
      setOpen(true);
    }, 700);
    return () => {
      window.clearTimeout(timer);
      if (showing === id) showing = null;
    };
  }, [id, auto, touring]);

  const close = () => {
    markRead(id);
    if (showing === id) showing = null;
    unasked.current = false;
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <PopoverTrigger asChild>
        <button ref={mark} type="button" aria-label={label ?? title} className={cn("text-muted-foreground hover:text-foreground hover:bg-accent/60 inline-flex size-7 shrink-0 items-center justify-center rounded-md transition-colors", open && "text-foreground bg-accent/60", className)}>
          <Info className="size-4" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        aria-label={title}
        onOpenAutoFocus={(event) => {
          if (unasked.current) event.preventDefault();
        }}
        className="flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 text-sm"
      >
        {heading ? <p className="font-semibold">{title}</p> : null}
        <div className="text-muted-foreground flex flex-col gap-2 leading-relaxed text-pretty">{children}</div>
        <Button size="xs" variant="outline" className="mt-1 self-start" onClick={close}>
          {messages.workspace.tip.gotIt}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
