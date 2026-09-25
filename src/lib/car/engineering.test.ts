// @vitest-environment node
import { describe, expect, it } from "vitest";
import { rulesetById } from "@/lib/spec/rulesets";
import { aeroByVersion, dragAtReference, draggingWheels, frictionFromRolldown, latestMeasurements, massBudget, measuredFriction, minMassG, offNominal } from "@/lib/car/engineering";
import { MASS_MARGIN_G } from "@/lib/race/model";
import { exampleSeason } from "@/lib/season/example";
import type { BuildPart, FrictionTest } from "@/lib/season/types";

const season = exampleSeason();
const part = (id: string, massG: number | null): BuildPart => ({ id, name: id, kind: "other", count: 1, process: "print", stage: "make", done: false, ownerId: null, next: "", waiting: null, stuck: "", massG, idleDays: 0 });

describe("the mass budget", () => {
  it("adds up what is weighed and says what is not, so a partial total reads as a floor", () => {
    const budget = massBudget([part("a", 30), part("b", 12.4), part("c", null)], 48);
    expect(budget.weighedG).toBeCloseTo(42.4, 6);
    expect(budget.weighed).toBe(2);
    expect(budget.missing.map((entry) => entry.id)).toEqual(["c"]);
    expect(budget.complete).toBe(false);
  });

  it("measures headroom against the minimum plus the margin for the scales", () => {
    const budget = massBudget([part("a", 49)], 48);
    expect(budget.complete).toBe(true);
    expect(budget.headroomG).toBeCloseTo(1 - MASS_MARGIN_G, 6);
    expect(massBudget([part("a", 47.5)], 48).headroomG).toBeLessThan(0);
  });

  it("reads the minimum from the rule set, and has none where the set gives none", () => {
    expect(minMassG(rulesetById("final-2026")!)).toBe(48);
    expect(minMassG(rulesetById("entry-2025-26")!)).toBeNull();
  });
});

describe("drag per version", () => {
  it("moves a figure at another speed to the reference speed by the square of speed", () => {
    expect(dragAtReference({ dragN: 0.1, speedMs: 10 })).toBeCloseTo(0.4, 6);
    expect(dragAtReference({ dragN: 0.142, speedMs: 20 })).toBeCloseTo(0.142, 6);
  });

  it("takes the middle figure of each version, which for the sample matches the versions' drag", () => {
    const aero = aeroByVersion(season.aero);
    expect(aero.get("v4")?.dragN).toBeCloseTo(0.143, 3);
    expect(aero.get("v4")?.count).toBe(4);
    expect(aero.get("v4")?.methods.sort()).toEqual(["cfd", "tunnel"]);
    for (const version of season.versions) expect(Math.abs((aero.get(version.id)?.dragN ?? 0) - version.dragN)).toBeLessThan(0.003);
  });
});

describe("rolling friction", () => {
  it("is the release height over the distance coasted", () => {
    expect(frictionFromRolldown({ heightMm: 150, distanceMm: 5000 })).toBeCloseTo(0.03, 6);
    expect(frictionFromRolldown({ heightMm: 150, distanceMm: 100 })).toBeNull();
    expect(frictionFromRolldown({ heightMm: null, distanceMm: 5000 })).toBeNull();
  });

  it("takes the middle roll-down of the version, close to the value the model assumes", () => {
    const friction = measuredFriction(season.frictionTests, "v4");
    expect(friction?.count).toBe(2);
    expect(friction!.value).toBeGreaterThan(0.028);
    expect(friction!.value).toBeLessThan(0.031);
    expect(measuredFriction(season.frictionTests, "v1")).toBeNull();
  });

  it("finds the wheel that spins well short of the freest one", () => {
    expect(draggingWheels(season.frictionTests, "v4").map((entry) => entry.wheel)).toEqual(["Rear left"]);
    const one: FrictionTest[] = [{ id: "x", kind: "spin", versionId: "v4", heightMm: null, distanceMm: null, wheel: "Front left", seconds: 3, note: "", byId: "u", at: 0 }];
    expect(draggingWheels(one, "v4")).toEqual([]);
  });
});

describe("measurements", () => {
  it("keeps the newest of each dimension on a car, and how far it is off CAD", () => {
    const latest = latestMeasurements(season.measurements, "car-a");
    expect(latest.get("width_mm")?.measured).toBe(65.2);
    expect(offNominal(latest.get("width_mm")!)).toBeCloseTo(0.2, 6);
    expect(offNominal(latest.get("mass_g")!)).toBeNull();
    expect(latestMeasurements(season.measurements, "car-b").size).toBe(0);
  });
});
