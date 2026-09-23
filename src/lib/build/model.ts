import type { BuildLogEntry, BuildPart, BuildProcess, BuildStage, Id } from "@/lib/season/types";

/**
 * The path every part of the car takes from an idea to the track. In order, because it is a
 * path: a part is at one stage, and everything before it is done.
 */
export const BUILD_STAGES: readonly BuildStage[] = ["design", "cad", "check", "make", "finish", "fit", "test"];

/**
 * Not every part goes every step. A bought bearing is chosen, checked, ordered, fitted and tested,
 * with nothing to model and nothing to paint; anything the team makes goes the whole way.
 */
const STAGES_FOR: Record<BuildProcess, readonly BuildStage[]> = {
  cnc: BUILD_STAGES,
  print: BUILD_STAGES,
  laser: BUILD_STAGES,
  hand: ["design", "make", "finish", "fit", "test"],
  bought: ["design", "check", "make", "fit", "test"],
};

export function stagesFor(process: BuildProcess): readonly BuildStage[] {
  return STAGES_FOR[process];
}

/** A part's stage as a step on its own path; a stage its process skips counts as the next one it takes. */
export function stepOf(part: Pick<BuildPart, "stage" | "process">): number {
  const path = stagesFor(part.process);
  const exact = path.indexOf(part.stage);
  if (exact >= 0) return exact;
  const next = path.findIndex((stage) => BUILD_STAGES.indexOf(stage) > BUILD_STAGES.indexOf(part.stage));
  return next < 0 ? path.length - 1 : next;
}

/**
 * How far along a part is, from 0 to 1: the steps behind it over all its steps. A part at "test"
 * that has passed is `done`, which is a separate flag because the last step also has to happen.
 */
export function partProgress(part: Pick<BuildPart, "stage" | "process" | "done">): number {
  const path = stagesFor(part.process);
  if (part.done) return 1;
  return stepOf(part) / path.length;
}

/** The stage after this one on the part's own path, or null when it is at the last. */
export function nextStage(part: Pick<BuildPart, "stage" | "process">): BuildStage | null {
  const path = stagesFor(part.process);
  return path[stepOf(part) + 1] ?? null;
}

export interface CarProgress {
  /** Parts whose whole path is done. */
  done: number;
  total: number;
  /** Mean progress over every part, 0 to 1. Each part counts once, however many copies it has. */
  share: number;
  /** How many parts sit at each stage now, finished parts left out. */
  byStage: Record<BuildStage, number>;
}

export function carProgress(parts: BuildPart[]): CarProgress {
  const byStage = Object.fromEntries(BUILD_STAGES.map((stage) => [stage, 0])) as Record<BuildStage, number>;
  for (const part of parts) if (!part.done) byStage[part.stage] += 1;
  const done = parts.filter((part) => part.done).length;
  const share = parts.length ? parts.reduce((sum, part) => sum + partProgress(part), 0) / parts.length : 0;
  return { done, total: parts.length, share, byStage };
}

/**
 * The part holding the car back: the one furthest from done, and of those the one that has sat
 * still longest. A car is only as far along as its slowest part, which is where help goes first.
 */
export function slowest(parts: BuildPart[]): BuildPart | null {
  const open = parts.filter((part) => !part.done);
  if (open.length === 0) return null;
  return [...open].sort((a, b) => partProgress(a) - partProgress(b) || b.idleDays - a.idleDays)[0]!;
}

/** Parts waiting on something outside the team (a machine, a print, paint drying, a delivery), longest first. */
export function waiting(parts: BuildPart[]): BuildPart[] {
  return parts.filter((part) => !part.done && part.waiting !== null).sort((a, b) => (b.waiting?.days ?? 0) - (a.waiting?.days ?? 0));
}

/** Parts nobody has picked up. */
export function unowned(parts: BuildPart[]): BuildPart[] {
  return parts.filter((part) => !part.done && part.ownerId === null);
}

/** A part left alone this long while not waiting on anything has probably stalled. */
export const STALL_DAYS = 7;

export function stalled(parts: BuildPart[]): BuildPart[] {
  return parts.filter((part) => !part.done && part.waiting === null && part.idleDays >= STALL_DAYS);
}

/** One person's parts, the least advanced first, since that is the one to move. */
export function partsFor(parts: BuildPart[], memberId: Id): BuildPart[] {
  return parts.filter((part) => !part.done && part.ownerId === memberId).sort((a, b) => partProgress(a) - partProgress(b));
}

export interface Day {
  /** 0 is today. */
  daysAgo: number;
  minutes: number;
  /** People who logged anything that day. */
  people: number;
}

/**
 * Work logged per day over the last `days` days, oldest first: the team's momentum, drawn as it
 * is rather than as a streak to protect. A quiet day is just a quiet day.
 */
export function momentum(log: BuildLogEntry[], days = 14): Day[] {
  return Array.from({ length: days }, (_, index) => {
    const daysAgo = days - 1 - index;
    const entries = log.filter((entry) => entry.daysAgo === daysAgo);
    return { daysAgo, minutes: entries.reduce((sum, entry) => sum + entry.minutes, 0), people: new Set(entries.map((entry) => entry.memberId)).size };
  });
}

/** Minutes logged in the last seven days, and by how many people. */
export function thisWeek(log: BuildLogEntry[]): { minutes: number; people: number; entries: number } {
  const recent = log.filter((entry) => entry.daysAgo < 7);
  return { minutes: recent.reduce((sum, entry) => sum + entry.minutes, 0), people: new Set(recent.map((entry) => entry.memberId)).size, entries: recent.length };
}

/** "2 h 40 min", "45 min": time the way a person says it. */
export function duration(minutes: number): { hours: number; minutes: number } {
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}
