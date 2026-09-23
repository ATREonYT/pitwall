// @vitest-environment node
import { describe, expect, it } from "vitest";
import { calibrate, levers, median, simulate, spread, TYPICAL_FRICTION } from "@/lib/race/model";

const v4 = { massG: 49.1, dragN: 0.142 };
const typical = { impulseNs: 1.5, friction: TYPICAL_FRICTION };

describe("the race-time model", () => {
  it("runs a car of the class down the track in about the time real cars take", () => {
    const run = simulate(v4, typical);
    expect(run.timeS).toBeGreaterThan(1.0);
    expect(run.timeS).toBeLessThan(1.4);
    // Around 70 km/h at the top, as the cartridge's energy allows.
    expect(run.topSpeedMs).toBeGreaterThan(15);
    expect(run.topSpeedMs).toBeLessThan(25);
  });

  it("is faster for a lighter car, less drag, less friction and more push, and never the other way", () => {
    const base = simulate(v4, typical).timeS;
    expect(simulate({ ...v4, massG: 48.1 }, typical).timeS).toBeLessThan(base);
    expect(simulate({ ...v4, dragN: 0.12 }, typical).timeS).toBeLessThan(base);
    expect(simulate(v4, { ...typical, friction: 0.02 }).timeS).toBeLessThan(base);
    expect(simulate(v4, { ...typical, impulseNs: 1.6 }).timeS).toBeLessThan(base);
  });

  it("fits the cartridge push to the team's own times and says how well it fits", () => {
    const measured = [
      { massG: 52.0, dragN: 0.171, timeS: 1.262 },
      { massG: 50.2, dragN: 0.158, timeS: 1.231 },
      { massG: 48.4, dragN: 0.151, timeS: 1.212 },
      { massG: 49.1, dragN: 0.142, timeS: 1.198 },
    ];
    const fitted = calibrate(measured);
    expect(fitted.points).toBe(4);
    for (const point of measured) expect(Math.abs(simulate(point, fitted).timeS - point.timeS)).toBeLessThan(0.02);
    expect(fitted.rmsS).toBeLessThan(0.012);
  });

  it("recovers a known push from times it produced", () => {
    const truth = { impulseNs: 1.62, friction: TYPICAL_FRICTION };
    const cars = [v4, { massG: 51, dragN: 0.16 }];
    const fitted = calibrate(cars.map((car) => ({ ...car, timeS: simulate(car, truth).timeS })));
    expect(fitted.impulseNs).toBeCloseTo(1.62, 3);
    expect(fitted.rmsS).toBeLessThan(0.0002);
  });

  it("falls back to a typical push when there is nothing to fit, and says so", () => {
    const fitted = calibrate([]);
    expect(fitted.points).toBe(0);
    expect(Number.isNaN(fitted.rmsS)).toBe(true);
    expect(simulate(v4, fitted).timeS).toBeLessThan(1.4);
  });

  it("ranks what the car's levers are worth, and leaves out mass the rules will not let it lose", () => {
    const fitted = calibrate([{ ...v4, timeS: 1.198 }]);
    const list = levers(v4, fitted, 48);
    expect(list.map((lever) => lever.key)).toContain("mass");
    for (let i = 1; i < list.length; i += 1) expect(list[i - 1]!.savingS).toBeGreaterThanOrEqual(list[i]!.savingS);
    for (const lever of list) expect(lever.savingS).toBeGreaterThan(0);
    // A gram is worth about a hundredth of a second to a car of this class: the rule of thumb teams quote.
    const mass = list.find((lever) => lever.key === "mass")!;
    expect(mass.perUnitS).toBeGreaterThan(0.008);
    expect(mass.perUnitS).toBeLessThan(0.02);
    expect(mass.change).toBeCloseTo(49.1 - 48.2, 5);
    expect(levers({ ...v4, massG: 48.2 }, fitted, 48).map((lever) => lever.key)).not.toContain("mass");
  });

  it("summarises runs by their middle and their spread", () => {
    expect(median([1.21, 1.2, 1.25])).toBeCloseTo(1.21, 6);
    expect(median([1.2, 1.22])).toBeCloseTo(1.21, 6);
    expect(Number.isNaN(median([]))).toBe(true);
    expect(spread([1.2, 1.2, 1.2])).toBe(0);
    expect(spread([1.19, 1.21])).toBeCloseTo(0.01414, 4);
    expect(Number.isNaN(spread([1.2]))).toBe(true);
  });
});
