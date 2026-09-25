import { describe, expect, it } from "vitest";
import { compareRuns, t95 } from "@/lib/race/noise";

describe("telling a quicker car from a better cartridge", () => {
  it("waits for three runs on each version", () => {
    const result = compareRuns([1.2, 1.21], [1.25, 1.24, 1.26]);
    expect(result.verdict).toBe("few");
    expect(result.runsNeeded).toBe(3);
    expect(result.deltaS).toBeCloseTo(-0.045, 6);
  });

  it("calls a gap far wider than the scatter a real change", () => {
    const result = compareRuns([1.198, 1.201, 1.199, 1.2], [1.231, 1.229, 1.232, 1.23]);
    expect(result.verdict).toBe("quicker");
    expect(result.deltaS).toBeCloseTo(-0.031, 6);
    expect(result.noiseS).toBeLessThan(0.004);
    expect(result.runsNeeded).toBeNull();
    expect(compareRuns([1.231, 1.229, 1.232, 1.23], [1.198, 1.201, 1.199, 1.2]).verdict).toBe("slower");
  });

  it("calls a gap inside the scatter noise, and says how many runs would tell", () => {
    const result = compareRuns([1.19, 1.21, 1.18, 1.2], [1.21, 1.2, 1.22, 1.2]);
    expect(result.verdict).toBe("noise");
    expect(Math.abs(result.deltaS)).toBeLessThan(result.noiseS);
    // 0.0125 s against runs that scatter by about 0.011 s: seven runs each would show it.
    expect(result.runsNeeded).toBe(7);
  });

  it("gives up on a gap too small for a track day to show", () => {
    const result = compareRuns([1.2, 1.22, 1.19, 1.21], [1.21, 1.2, 1.22, 1.2]);
    expect(result.verdict).toBe("noise");
    expect(result.runsNeeded).toBeNull();
  });

  it("does not divide by nothing when every run is the same", () => {
    expect(compareRuns([1.2, 1.2, 1.2], [1.2, 1.2, 1.2])).toMatchObject({ verdict: "noise", noiseS: 0, runsNeeded: null });
    expect(compareRuns([1.19, 1.19, 1.19], [1.2, 1.2, 1.2]).verdict).toBe("quicker");
  });

  it("uses Student's t, which is wide for few runs and 1.96 for many", () => {
    expect(t95(1)).toBe(12.71);
    expect(t95(4)).toBe(2.78);
    // Between rows it takes the wider one, so it never calls noise a change.
    expect(t95(11)).toBe(2.23);
    expect(t95(500)).toBe(1.96);
    expect(t95(0.5)).toBe(12.71);
  });
});
