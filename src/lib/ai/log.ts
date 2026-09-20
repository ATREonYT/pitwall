"use client";

import { create } from "zustand";
import { LOG_COLUMNS } from "@/lib/ai/principles";

/** One use of AI, recorded the way the competition's log wants it, plus what we need to show it. */
export interface AiLogEntry {
  id: string;
  /** ISO timestamp. */
  when: string;
  tool: string;
  area: string;
  /** Our own summary of the prompt, never the model's, at most 300 characters. */
  prompt: string;
  /** The answer as shown, kept so the row can be checked later. Never exported anywhere judged. */
  output: string;
  used: "" | "as_is" | "edited" | "discarded";
  usedNote: string;
  verified: string;
  memberId: string | null;
}

const KEY = "pitwall.ai-log";

interface AiLogState {
  entries: AiLogEntry[];
  ready: boolean;
  hydrate: () => void;
  add: (entry: Omit<AiLogEntry, "id" | "when">) => string;
  update: (id: string, patch: Partial<AiLogEntry>) => void;
}

function read(): AiLogEntry[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AiLogEntry[]) : [];
  } catch {
    return [];
  }
}

export const useAiLog = create<AiLogState>((set, get) => {
  const persist = () => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(get().entries));
    } catch {
      // Out of room is not worth losing the screen over; the row is still on screen.
    }
  };
  return {
    entries: [],
    ready: false,
    hydrate: () => set({ entries: read(), ready: true }),
    add: (entry) => {
      const id = `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      set((state) => ({ entries: [{ ...entry, id, when: new Date().toISOString() }, ...state.entries] }));
      persist();
      return id;
    },
    update: (id, patch) => {
      set((state) => ({ entries: state.entries.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)) }));
      persist();
    },
  };
});

const USED_TEXT: Record<AiLogEntry["used"], string> = {
  "": "",
  as_is: "Used as it came",
  edited: "Edited before use",
  discarded: "Discarded",
};

function cell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/**
 * The log as the competition's template lays it out: its seven columns, in its order, one row per
 * use. Nothing from the model's output goes in, because the log is about the use, not the answer.
 */
export function toCsv(entries: AiLogEntry[], nameOf: (id: string | null) => string): string {
  const rows = entries.map((entry) => [
    entry.when.slice(0, 10),
    entry.tool,
    entry.area,
    entry.prompt,
    [USED_TEXT[entry.used], entry.usedNote].filter(Boolean).join(". "),
    entry.verified,
    nameOf(entry.memberId),
  ]);
  return [LOG_COLUMNS.map(cell).join(","), ...rows.map((row) => row.map(cell).join(","))].join("\n");
}
