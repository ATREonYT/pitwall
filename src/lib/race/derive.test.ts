// @vitest-environment node
import { describe, expect, it } from "vitest";
import { raceSummary, starters, versionRuns } from "@/lib/race/derive";
import { exampleSeason } from "@/lib/season/example";

describe("the race summary for the sample team", () => {
  const season = exampleSeason();
  const summary = raceSummary(season);

  it("agrees with every version's recorded best time", () => {
    for (const entry of versionRuns(season)) expect(entry.bestS).toBeCloseTo(entry.version.bestS, 6);
  });

  it("measures the time still to find against the team's own target", () => {
    expect(summary.current?.version.id).toBe("v4");
    expect(summary.targetS).toBeCloseTo(1.15, 6);
    expect(summary.gapS).toBeCloseTo(0.048, 6);
  });

  it("fits the model to the team's runs closely enough to compare changes", () => {
    expect(summary.calibration.points).toBe(4);
    expect(summary.calibration.rmsS).toBeLessThan(0.012);
    expect(Math.abs(summary.modelS - (summary.current?.medianS ?? 0))).toBeLessThan(0.015);
  });

  it("says the newest version's gain over the one before is bigger than the cartridges' scatter", () => {
    expect(summary.change?.older.version.id).toBe("v3");
    expect(summary.change?.comparison.verdict).toBe("quicker");
    expect(summary.change!.comparison.deltaS).toBeCloseTo(-0.0137, 3);
    expect(Math.abs(summary.change!.comparison.deltaS)).toBeGreaterThan(summary.change!.comparison.noiseS);
  });

  it("puts getting down to the minimum mass first for a car 1.1 g over it", () => {
    expect(summary.minMassG).toBe(48);
    expect(summary.levers[0]?.key).toBe("mass");
    expect(summary.levers[0]!.savingS).toBeGreaterThan(0.005);
  });

  it("finds the quicker, reliable starter and what swapping would save each race", () => {
    expect(summary.currentStarter?.name).toBe("Alex");
    expect(summary.bestStarter?.name).toBe("Maya");
    expect(summary.startSavingS).toBeGreaterThan(0.01);
    expect(summary.startSavingS).toBeLessThan(0.04);
  });

  it("flags v4's runs as looser than cartridges alone explain", () => {
    expect(summary.loose).toBe(true);
  });

  it("does not trust a starter with too few goes or too many jump starts", () => {
    const people = starters({ ...season, starts: [{ id: "x", memberId: "u-noa", ms: 150, daysAgo: 0 }] });
    expect(people.find((entry) => entry.name === "Noa")?.ready).toBe(false);
    const jumpy = starters({ ...season, starts: Array.from({ length: 8 }, (_, i) => ({ id: `j${i}`, memberId: "u-dan", ms: i < 3 ? null : 150, daysAgo: 0 })) });
    expect(jumpy.find((entry) => entry.name === "Dan")?.ready).toBe(false);
  });
});
