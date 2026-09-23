"use client";

import { create } from "zustand";

/**
 * The guided tour: which step is showing and whether this person has seen the invitation. Kept
 * in memory for moves inside the app, in local storage for a reload, and carried in `?tour=` on
 * the links between screens, so it survives pages that load from scratch (the published preview
 * is one file per screen). Every storage call is guarded: blocked storage only means the tour
 * starts from the top again after a reload.
 */
export const TOUR_KEY = "pitwall.tour";

export interface TourStep {
  key: "next" | "strip" | "playbook" | "car" | "race" | "portfolio" | "help";
  /** The section it happens in. */
  section: "today" | "plan" | "car" | "race" | "portfolio";
  /** Extra query for the section, like the playbook tab. */
  query?: string;
  /** The `data-tour` value of the thing it points at. */
  target: string;
}

export const TOUR_STEPS: readonly TourStep[] = [
  { key: "next", section: "today", target: "next-move" },
  { key: "strip", section: "today", target: "season-strip" },
  { key: "playbook", section: "plan", query: "tab=playbook", target: "playbook" },
  { key: "car", section: "car", target: "build" },
  { key: "race", section: "race", target: "race" },
  { key: "portfolio", section: "portfolio", target: "portfolio" },
  { key: "help", section: "portfolio", target: "help" },
];

/** Where a step lives, with the tour's place carried along (1-based in the address). */
export function tourHref(index: number): string {
  const step = TOUR_STEPS[index]!;
  return `/app/${step.section}?${step.query ? `${step.query}&` : ""}tour=${index + 1}`;
}

interface Saved {
  active: boolean;
  step: number;
  seen: boolean;
}

interface TourState extends Saved {
  ready: boolean;
  hydrate: () => void;
  start: () => void;
  go: (step: number) => void;
  end: () => void;
  /** Declines the invitation without taking the tour. */
  dismiss: () => void;
}

function read(): Saved {
  try {
    const raw = window.localStorage.getItem(TOUR_KEY);
    if (!raw) return { active: false, step: 0, seen: false };
    const parsed = JSON.parse(raw) as Partial<Saved>;
    const step = typeof parsed.step === "number" && parsed.step >= 0 && parsed.step < TOUR_STEPS.length ? Math.floor(parsed.step) : 0;
    return { active: parsed.active === true, step, seen: parsed.seen === true };
  } catch {
    return { active: false, step: 0, seen: false };
  }
}

function save({ active, step, seen }: Saved) {
  try {
    window.localStorage.setItem(TOUR_KEY, JSON.stringify({ active, step, seen }));
  } catch {
    // A browser that keeps nothing still gets the tour; it just starts over on a reload.
  }
}

export const useTour = create<TourState>((set, get) => ({
  active: false,
  step: 0,
  seen: false,
  ready: false,
  hydrate: () => {
    if (get().ready) return;
    // A tour started before this page loaded (from the site's menu, in memory) wins over storage.
    set(get().active ? { ready: true } : { ...read(), ready: true });
  },
  start: () => {
    set({ active: true, step: 0, seen: true });
    save(get());
  },
  go: (step) => {
    set({ active: true, step: Math.min(TOUR_STEPS.length - 1, Math.max(0, step)), seen: true });
    save(get());
  },
  end: () => {
    set({ active: false, step: 0, seen: true });
    save(get());
  },
  dismiss: () => {
    set({ seen: true });
    save(get());
  },
}));

/** Starts the tour from outside the workspace, for the page that opens next. */
export function startTour(): void {
  useTour.getState().start();
}
