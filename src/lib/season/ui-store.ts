"use client";

import { create } from "zustand";
import type { Id } from "@/lib/season/types";

/** Which drawer is open. One at a time; the shell renders it. */
export type Drawer = { kind: "task"; id: Id } | { kind: "milestone"; id: Id } | { kind: "sponsor"; id: Id } | { kind: "checkin" } | { kind: "new-task"; milestoneId?: Id; /** From the calendar: the day that was picked. */ dueInDays?: number } | { kind: "assign"; memberId?: Id } | { kind: "identity" } | { kind: "part"; id: Id } | { kind: "log"; partId?: Id; /** Parking a running session: the time and the goal come from it. */ park?: boolean } | { kind: "run"; id: Id } | null;

interface UiState {
  drawer: Drawer;
  /** The command menu. One instance, mounted by the shell; buttons anywhere open it. */
  palette: boolean;
  /** The menu was opened to ask the race engineer rather than to go somewhere. */
  ask: boolean;
  /** The "what is where and which key does it" sheet, on ? and the help button. */
  help: boolean;
  open: (drawer: Exclude<Drawer, null>) => void;
  close: () => void;
  setPalette: (open: boolean, ask?: boolean) => void;
  setHelp: (open: boolean) => void;
}

export const useUi = create<UiState>((set) => ({
  drawer: null,
  palette: false,
  ask: false,
  help: false,
  open: (drawer) => set({ drawer, palette: false, ask: false, help: false }),
  close: () => set({ drawer: null }),
  setPalette: (palette, ask = false) => set({ palette, ask: palette && ask }),
  setHelp: (help) => set({ help }),
}));
