"use client";

import { create } from "zustand";

/**
 * The getting-started list: five things that, done once, teach the whole loop. Each ticks itself
 * when the person actually does it (see SeasonSignals), and the list is kept per browser so it
 * does not start over when the sample season does.
 */
export type StartKey = "tour" | "finish" | "plan" | "checkin" | "handout" | "evidence";

export const START_KEYS_MANAGER: readonly StartKey[] = ["tour", "finish", "plan", "checkin", "handout"];
export const START_KEYS_MEMBER: readonly StartKey[] = ["tour", "finish", "plan", "checkin", "evidence"];

const KEY = "pitwall.start";

interface Saved {
  done: StartKey[];
  hidden: boolean;
}

interface OnboardingState extends Saved {
  ready: boolean;
  hydrate: () => void;
  mark: (key: StartKey) => void;
  hide: () => void;
}

function read(): Saved {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { done: [], hidden: false };
    const parsed = JSON.parse(raw) as Partial<Saved>;
    return { done: Array.isArray(parsed.done) ? (parsed.done.filter((key) => typeof key === "string") as StartKey[]) : [], hidden: parsed.hidden === true };
  } catch {
    return { done: [], hidden: false };
  }
}

function save({ done, hidden }: Saved) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ done, hidden }));
  } catch {
    // Nowhere to keep it: the list still works for this visit.
  }
}

export const useOnboarding = create<OnboardingState>((set, get) => ({
  done: [],
  hidden: false,
  ready: false,
  hydrate: () => {
    if (get().ready) return;
    const saved = read();
    // Anything ticked before the list loaded from storage is kept alongside what was saved.
    set({ done: [...new Set([...saved.done, ...get().done])], hidden: saved.hidden, ready: true });
  },
  mark: (key) => {
    if (get().done.includes(key)) return;
    set({ done: [...get().done, key] });
    save(get());
  },
  hide: () => {
    set({ hidden: true });
    save(get());
  },
}));
