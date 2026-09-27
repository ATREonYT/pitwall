"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Link, { usePathname, useSearchParams } from "@/lib/workspace-navigation";
import { Button } from "@/components/ui/button";
import { fill, messages } from "@/lib/messages";
import { useOnboarding } from "@/lib/onboarding";
import { replaceQuery } from "@/lib/season/url";
import { TOUR_STEPS, tourHref, useTour } from "@/lib/tour";
import { cn } from "@/lib/utils";

const t = messages.tour;
const CARD_WIDTH = 336;
const MARGIN = 16;

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** The visible part of an element, so a ring never runs off the screen. */
function visibleBox(node: Element): Box {
  const rect = node.getBoundingClientRect();
  const top = Math.max(rect.top, 8);
  const left = Math.max(rect.left, 8);
  const bottom = Math.min(rect.bottom, window.innerHeight - 8);
  const right = Math.min(rect.right, window.innerWidth - 8);
  return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

/**
 * Where the card sits: under the thing it points at, or over it, or, when the thing fills the
 * screen, in the corner. On a phone it docks above the bottom bar.
 */
function place(box: Box | null, phone: boolean, cardHeight: number): CSSProperties {
  if (phone) return { left: 12, right: 12, bottom: "calc(env(safe-area-inset-bottom, 0px) + 68px)" };
  const corner = { right: 24, bottom: 24, width: CARD_WIDTH };
  if (!box) return corner;
  const left = Math.min(Math.max(box.left, MARGIN), window.innerWidth - CARD_WIDTH - MARGIN);
  if (window.innerHeight - (box.top + box.height) > cardHeight + 28) return { top: box.top + box.height + 14, left, width: CARD_WIDTH };
  if (box.top > cardHeight + 28) return { top: box.top - cardHeight - 14, left, width: CARD_WIDTH };
  return corner;
}

/**
 * The guided tour: six stops across the workspace, one sentence each. A soft ring marks the
 * thing being explained and the rest of the page stays usable underneath. Next moves between
 * screens with the tour's place in the address, so it carries on after a full page load. Escape
 * ends it; Help starts it again.
 */
export function Tour() {
  const ready = useTour((state) => state.ready);
  const active = useTour((state) => state.active);
  const step = useTour((state) => state.step);
  const hydrate = useTour((state) => state.hydrate);
  const go = useTour((state) => state.go);
  const end = useTour((state) => state.end);
  const mark = useOnboarding((state) => state.mark);
  const params = useSearchParams();
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const [box, setBox] = useState<Box | null>(null);
  const [phone, setPhone] = useState(false);
  const [cardHeight, setCardHeight] = useState(180);
  const card = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => hydrate(), [hydrate]);

  // A step carried in the address takes over, then leaves the address clean.
  const carried = params.get("tour");
  useEffect(() => {
    if (!carried) return;
    const index = Number(carried) - 1;
    if (Number.isInteger(index) && index >= 0 && index < TOUR_STEPS.length) go(index);
    replaceQuery({ tour: null });
  }, [carried, go]);

  const current = active ? TOUR_STEPS[step] : undefined;
  const section = /^\/app\/([a-z]+)/.exec(pathname)?.[1];
  const here = Boolean(current && section === current.section);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setPhone(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Find the thing this step explains, bring it into view, and follow it as the page moves.
  useEffect(() => {
    if (!current || !here) {
      setBox(null);
      return;
    }
    let node: Element | null = null;
    let tries = 0;
    let frame = 0;
    let pending = 0;
    const measure = () => setBox(node ? visibleBox(node) : null);
    const find = () => {
      node = [...document.querySelectorAll(`[data-tour="${current.target}"]`)].find((candidate) => candidate.getBoundingClientRect().width > 0) ?? null;
      if (!node) {
        if ((tries += 1) < 90) frame = requestAnimationFrame(find);
        else setBox(null);
        return;
      }
      const rect = node.getBoundingClientRect();
      if (rect.top < 64 || rect.bottom > window.innerHeight - 24) node.scrollIntoView({ block: rect.height > window.innerHeight * 0.6 ? "start" : "center", behavior: reduced ? "auto" : "smooth" });
      measure();
    };
    const follow = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(measure);
    };
    setBox(null);
    find();
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(pending);
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
    };
  }, [current, here, reduced]);

  useLayoutEffect(() => {
    if (card.current) setCardHeight(card.current.getBoundingClientRect().height);
  }, [step, active, phone]);

  // Each stop is announced: the title takes focus without moving the page.
  useEffect(() => {
    if (active) title.current?.focus({ preventScroll: true });
  }, [active, step]);

  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") end();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, end]);

  if (!ready || !current) return null;
  const copy = t.steps[current.key];
  const last = step === TOUR_STEPS.length - 1;
  const next = TOUR_STEPS[step + 1];
  const prev = TOUR_STEPS[step - 1];
  const sameScreen = (other: (typeof TOUR_STEPS)[number] | undefined) => other && other.section === current.section && other.query === current.query;
  const ring = here && box && box.width > 0 && box.height > 0;

  return (
    <>
      {ring ? (
        <div
          className="tour-ring"
          aria-hidden="true"
          style={{ top: box.top - 6, left: box.left - 6, width: box.width + 12, height: box.height + 12 }}
        />
      ) : null}
      <AnimatePresence mode="wait" initial={true}>
        <motion.div
          key={step}
          ref={card}
          role="dialog"
          aria-modal="false"
          aria-labelledby="tour-title"
          aria-describedby="tour-body"
          className={cn("tour-card", phone && "is-docked")}
          style={place(ring ? box : null, phone, cardHeight)}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] } }}
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
        >
          <div className="flex items-center gap-2">
            <span data-tour-step className="label-quiet text-muted-foreground">{fill(t.step, { n: step + 1, total: TOUR_STEPS.length })}</span>
            <span className="tour-dots" aria-hidden="true">
              {TOUR_STEPS.map((entry, index) => (
                <span key={entry.key} className={cn(index === step && "is-current", index < step && "is-past")} />
              ))}
            </span>
            <button type="button" onClick={end} aria-label={t.close} title={t.close} className="text-muted-foreground hover:text-foreground hover:bg-accent ml-auto inline-flex size-7 items-center justify-center rounded-md transition-colors">
              <X className="size-3.5" />
            </button>
          </div>
          <h2 id="tour-title" ref={title} tabIndex={-1} className="text-[0.9375rem] font-semibold tracking-[-0.012em] outline-none">
            {copy.title}
          </h2>
          <p id="tour-body" className="text-muted-foreground text-[0.875rem] leading-relaxed text-pretty">
            {copy.body}
          </p>
          <div className="flex items-center gap-1.5 pt-1">
            {prev ? (
              sameScreen(prev) ? (
                <Button variant="ghost" size="sm" onClick={() => go(step - 1)}>
                  {t.back}
                </Button>
              ) : (
                <Button variant="ghost" size="sm" asChild>
                  <Link href={tourHref(step - 1)} onClick={() => go(step - 1)}>
                    {t.back}
                  </Link>
                </Button>
              )
            ) : null}
            <span className="ml-auto" />
            {!here ? (
              <Button size="sm" asChild>
                <Link href={tourHref(step)}>
                  {t.show}
                  <ArrowRight />
                </Link>
              </Button>
            ) : last ? (
              <Button
                size="sm"
                onClick={() => {
                  mark("tour");
                  end();
                }}
              >
                {t.finish}
              </Button>
            ) : sameScreen(next) ? (
              <Button size="sm" onClick={() => go(step + 1)}>
                {t.next}
                <ArrowRight />
              </Button>
            ) : (
              <Button size="sm" asChild>
                <Link href={tourHref(step + 1)} onClick={() => go(step + 1)}>
                  {t.next}
                  <ArrowRight />
                </Link>
              </Button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  );
}
