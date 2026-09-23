// @vitest-environment node
import { describe, expect, it } from "vitest";
import { raceSample } from "@/lib/race/sample";

describe("the race figures the site quotes", () => {
  it("are the sample team's own, ranked the way the workspace ranks them", () => {
    const sample = raceSample();
    expect(sample.version).toMatch(/^v4/);
    expect(sample.gapS).toBeCloseTo(sample.bestS - sample.targetS, 9);
    expect(sample.levers.map((lever) => lever.key)[0]).toBe("mass");
    for (let i = 1; i < sample.levers.length; i += 1) expect(sample.levers[i - 1]!.savingS).toBeGreaterThanOrEqual(sample.levers[i]!.savingS);
    expect(sample.starters.filter((starter) => starter.best)).toHaveLength(1);
  });

  it("survive the trip from server to page as plain JSON", () => {
    const sample = raceSample();
    expect(JSON.parse(JSON.stringify(sample))).toEqual(sample);
  });
});
