import { FREE_LIMITS, PRO_LIMITS, isPro, type Feature, type TeamPlan } from "@/lib/billing/plans";
import type { Id, Season } from "@/lib/season/types";

/**
 * How much of what a limit counts a team has used. Everything here is read off the team's own
 * data rather than kept as a separate counter, so it cannot drift from what the team can see:
 * the versions are the car versions, the packs are the exports on record.
 */
export interface Usage {
  versions: number;
  packs: number;
  /** Race engineer questions asked this calendar month, from the AI-use log. */
  questions: number;
}

export function usageOf(season: Pick<Season, "versions" | "exports">, questions = 0): Usage {
  return { versions: season.versions.length, packs: season.exports.length, questions };
}

/**
 * Whether a feature is open to the team right now. `left` is how many are left of a counted
 * allowance (null when nothing is counted); a closed gate says what the limit was, so the note
 * can say "you have used 1 of 1" rather than just "no".
 */
export type Gate = { open: true; left: number | null } | { open: false; limit: number | null; used: number | null };

const OPEN: Gate = { open: true, left: null };

function counted(limit: number, used: number): Gate {
  const left = limit - used;
  return left > 0 ? { open: true, left } : { open: false, limit, used };
}

export function gate(plan: TeamPlan, feature: Feature, usage: Usage): Gate {
  if (isPro(plan)) return feature === "engineer" ? counted(PRO_LIMITS.questions, usage.questions) : OPEN;
  switch (feature) {
    case "exportPacks":
      return counted(FREE_LIMITS.packs, usage.packs);
    case "engineer":
      return counted(FREE_LIMITS.questions, usage.questions);
    case "carHistory":
    case "compareVersions":
    case "raceLevers":
    case "whatIf":
      return { open: false, limit: null, used: null };
  }
}

/**
 * On Free, the newest `FREE_LIMITS.versions3d` car versions open in 3D and older ones keep their
 * numbers, notes and runs but not the model. The car being built is always the newest, so a free
 * team never loses sight of it; what Pro adds is the history.
 */
export function versionOpens(plan: TeamPlan, versions: readonly { id: Id }[], versionId: Id): boolean {
  if (isPro(plan)) return true;
  const index = versions.findIndex((version) => version.id === versionId);
  return index >= 0 && index < FREE_LIMITS.versions3d;
}

/**
 * On Free, "what changed" compares the newest version with the one before it: the change a team
 * is making now. Any other pair is Pro.
 */
export function pairOpens(plan: TeamPlan, versions: readonly { id: Id }[], from: Id, to: Id): boolean {
  if (isPro(plan)) return true;
  const newest = versions[0]?.id;
  const previous = versions[1]?.id;
  return (to === newest && from === previous) || (from === newest && to === previous);
}

/** How many of the ranked levers a free team sees with their worth. */
export function leversShown(plan: TeamPlan, count: number): number {
  return isPro(plan) ? count : Math.min(count, FREE_LIMITS.levers);
}
