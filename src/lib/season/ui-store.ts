"use client";

import { create } from "zustand";
import type { Id } from "@/lib/season/types";

/** Which drawer is open. One at a time; the shell renders it. */
export type Drawer = { kind: "task"; id: Id } | { kind: "milestone"; id: Id } | { kind: "sponsor"; id: Id } | { kind: "checkin" } | { kind: "new-task"; milestoneId?: Id } | null;

interface UiState {
  drawer: Drawer;
  /** The command menu. One instance, mounted by the shell; buttons anywhere open it. */
  palette: boolean;
  open: (drawer: Exclude<Drawer, null>) => void;
  close: () => void;
  setPalette: (open: boolean) => void;
}

export const useUi = create<UiState>((set) => ({
  drawer: null,
  palette: false,
  open: (drawer) => set({ drawer, palette: false }),
  close: () => set({ drawer: null }),
  setPalette: (palette) => set({ palette }),
}));
