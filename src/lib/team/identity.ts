"use client";

import { create } from "zustand";
import { DEFAULT_ACCENT, type AccentKey } from "@/lib/team/accents";

export type Density = "comfortable" | "compact";

export interface Identity {
  accent: AccentKey;
  /** A data URI, so a logo survives a reload without a server. Downscaled on upload. */
  logo: string | null;
  /** Overrides the season's team name when a team renames itself. */
  name: string | null;
  density: Density;
}

const EMPTY: Identity = { accent: DEFAULT_ACCENT, logo: null, name: null, density: "comfortable" };
const KEY = "pitwall.identity";

interface IdentityState extends Identity {
  /** False until the browser's saved identity has been read, so the first paint matches the server. */
  ready: boolean;
  hydrate: () => void;
  setAccent: (accent: AccentKey) => void;
  setLogo: (logo: string | null) => void;
  setName: (name: string | null) => void;
  setDensity: (density: Density) => void;
  reset: () => void;
}

function save(identity: Identity) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(identity));
  } catch {
    // A full or blocked store is not worth breaking the page over.
  }
}

function read(): Identity {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<Identity>;
    return {
      accent: typeof parsed.accent === "string" ? (parsed.accent as AccentKey) : EMPTY.accent,
      logo: typeof parsed.logo === "string" && parsed.logo.startsWith("data:image/") ? parsed.logo : null,
      name: typeof parsed.name === "string" && parsed.name.trim() !== "" ? parsed.name : null,
      density: parsed.density === "compact" ? "compact" : "comfortable",
    };
  } catch {
    return EMPTY;
  }
}

/**
 * How this workspace looks to the team that owns it: their colour, their logo, their name and how
 * tightly they want the rows packed. Kept in the browser for now; T11 moves it to the team row.
 */
export const useIdentity = create<IdentityState>((set, get) => {
  const commit = (patch: Partial<Identity>) => {
    const next: Identity = { accent: get().accent, logo: get().logo, name: get().name, density: get().density, ...patch };
    set(patch);
    save(next);
  };
  return {
    ...EMPTY,
    ready: false,
    hydrate: () => set({ ...read(), ready: true }),
    setAccent: (accent) => commit({ accent }),
    setLogo: (logo) => commit({ logo }),
    setName: (name) => commit({ name: name && name.trim() !== "" ? name.trim() : null }),
    setDensity: (density) => commit({ density }),
    reset: () => {
      set(EMPTY);
      save(EMPTY);
    },
  };
});
