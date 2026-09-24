"use client";

import { create } from "zustand";

/**
 * When the product may interrupt this person, kept in this browser until the team's workspace is
 * stored on the server. Everything starts quiet at night and with warnings off; nothing here is
 * ever used to bring someone back for the sake of it.
 */
export interface Prefs {
  notify: { mentions: boolean; digest: boolean; warnings: boolean };
  quiet: { from: string; to: string };
}

export const DEFAULT_PREFS: Prefs = { notify: { mentions: true, digest: true, warnings: false }, quiet: { from: "21:00", to: "07:00" } };
const KEY = "pitwall.prefs";
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function read(): Prefs {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Partial<Prefs> | null;
    if (!parsed) return DEFAULT_PREFS;
    return {
      notify: { ...DEFAULT_PREFS.notify, ...(parsed.notify ?? {}) },
      quiet: { from: TIME.test(parsed.quiet?.from ?? "") ? parsed.quiet!.from : DEFAULT_PREFS.quiet.from, to: TIME.test(parsed.quiet?.to ?? "") ? parsed.quiet!.to : DEFAULT_PREFS.quiet.to },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

interface PrefsState extends Prefs {
  ready: boolean;
  hydrate: () => void;
  setNotify: (key: keyof Prefs["notify"], on: boolean) => void;
  setQuiet: (quiet: Prefs["quiet"]) => void;
}

export const usePrefs = create<PrefsState>((set, get) => {
  const save = () => {
    try {
      const { notify, quiet } = get();
      window.localStorage.setItem(KEY, JSON.stringify({ notify, quiet }));
    } catch {
      // Blocked storage keeps the choice for this visit only.
    }
  };
  return {
    ...DEFAULT_PREFS,
    ready: false,
    hydrate: () => set({ ...read(), ready: true }),
    setNotify: (key, on) => {
      set((state) => ({ notify: { ...state.notify, [key]: on } }));
      save();
    },
    setQuiet: (quiet) => {
      if (!TIME.test(quiet.from) || !TIME.test(quiet.to)) return;
      set({ quiet });
      save();
    },
  };
});

/** Whether a moment falls in the quiet hours, which can run past midnight. */
export function inQuietHours(quiet: Prefs["quiet"], date: Date): boolean {
  const minutes = date.getHours() * 60 + date.getMinutes();
  const [fromH, fromM] = quiet.from.split(":").map(Number) as [number, number];
  const [toH, toM] = quiet.to.split(":").map(Number) as [number, number];
  const from = fromH * 60 + fromM;
  const to = toH * 60 + toM;
  return from <= to ? minutes >= from && minutes < to : minutes >= from || minutes < to;
}
