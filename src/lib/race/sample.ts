import { raceSummary } from "@/lib/race/derive";
import type { LeverKey } from "@/lib/race/model";
import { exampleSeason } from "@/lib/season/example";

export interface RaceSample {
  version: string;
  bestS: number;
  targetS: number;
  gapS: number;
  levers: { key: LeverKey; savingS: number }[];
  starters: { name: string; trainerS: number; best: boolean }[];
}

/**
 * The sample team's race figures, worked out by the product's own model, for the public site.
 * Computed on the server so the page quotes what the workspace would say, never a number typed
 * into the copy that could drift from it.
 */
export function raceSample(): RaceSample {
  const summary = raceSummary(exampleSeason());
  return {
    version: summary.current?.version.name ?? "",
    bestS: summary.current?.bestS ?? Number.NaN,
    targetS: summary.targetS,
    gapS: summary.gapS,
    levers: summary.levers.map((lever) => ({ key: lever.key, savingS: lever.savingS })),
    starters: summary.starters
      .filter((starter) => !Number.isNaN(starter.trainerS))
      .slice(0, 3)
      .map((starter) => ({ name: starter.name, trainerS: starter.trainerS, best: starter.memberId === summary.bestStarter?.memberId })),
  };
}
