"use client";

import { create } from "zustand";
import { fill, messages } from "@/lib/messages";
import { linkShort } from "@/lib/season/links";
import type { Id, LinkRef, Season } from "@/lib/season/types";

/**
 * Who else is in the workspace right now and what they are looking at, for "Noa is viewing v4".
 * A place is a short name the server stores as it is: a screen ("plan", "race") or a thing
 * ("car:v4", "part:bp-halo", "task:t-1", "run:tr-18"). The sync fills `others` from each poll;
 * the sample workspace fills it once with the sample team.
 */
export interface Here {
  memberId: Id;
  place: string;
  /** When their page last said so, in milliseconds since 1970. */
  at: number;
}

interface PresenceState {
  /** Where this person is, sent with the next poll. */
  place: string;
  others: Here[];
  setPlace: (place: string) => void;
  setOthers: (others: Here[]) => void;
}

export const usePresence = create<PresenceState>((set) => ({
  place: "",
  others: [],
  setPlace: (place) => set((state) => (state.place === place ? state : { place })),
  setOthers: (others) => set({ others }),
}));

const THINGS: Record<string, LinkRef["type"]> = { task: "task", part: "part", car: "version", run: "run" };

/** The thing a place is about, when it is one: "car:v4" is version v4. */
export function placeLink(place: string): LinkRef | null {
  const [kind, id] = place.split(":");
  const type = kind ? THINGS[kind] : undefined;
  return type && id ? { type, id } : null;
}

/** The place for a thing, the other way round. */
export function linkPlace(link: LinkRef): string {
  const kind = Object.entries(THINGS).find(([, type]) => type === link.type)?.[0] ?? link.type;
  return `${kind}:${link.id}`;
}

/** What someone is doing, in words: "viewing v4", "on the plan". */
export function placeLabel(season: Season, place: string): string {
  const p = messages.workspace.presence;
  const link = placeLink(place);
  if (link) return fill(p.viewing, { what: linkShort(season, link) });
  const screen = place.split(":")[0] ?? "";
  const name = (messages.nav as Record<string, unknown>)[screen];
  return typeof name === "string" ? fill(p.on, { screen: name }) : p.here;
}
