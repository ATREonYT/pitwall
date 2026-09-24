import { describe, expect, it } from "vitest";
import { TYPICAL_FRICTION, calibrate } from "@/lib/race/model";
import { whatIf, whatIfRanges } from "@/lib/race/whatif";

const car = { massG: 49.1, dragN: 0.142 };
const calibration = calibrate([{ ...car, timeS: 1.2 }]);
const same = { massG: car.massG, dragN: car.dragN, friction: calibration.friction };

describe("what if", () => {
  it("changes nothing when nothing changes", () => {
    const result = whatIf(car, calibration, same, 48);
    expect(result.deltaS).toBeCloseTo(0, 6);
    expect(result.timeS).toBeCloseTo(1.2, 2);
  });

  it("makes a lighter, slipperier, freer car faster, each on its own", () => {
    expect(whatIf(car, calibration, { ...same, massG: 48.3 }, 48).deltaS).toBeLessThan(0);
    expect(whatIf(car, calibration, { ...same, dragN: 0.13 }, 48).deltaS).toBeLessThan(0);
    expect(whatIf(car, calibration, { ...same, friction: TYPICAL_FRICTION / 2 }, 48).deltaS).toBeLessThan(0);
    expect(whatIf(car, calibration, { ...same, massG: 51 }, 48).deltaS).toBeGreaterThan(0);
  });

  it("says when a change goes under the minimum mass", () => {
    expect(whatIf(car, calibration, { ...same, massG: 47.8 }, 48).underMass).toBe(true);
    expect(whatIf(car, calibration, { ...same, massG: 48.2 }, 48).underMass).toBe(false);
  });

  it("offers ranges that include the car as it is and reach below the limit", () => {
    const ranges = whatIfRanges(car, 48);
    expect(ranges.massG.min).toBeLessThan(48);
    expect(ranges.massG.max).toBeGreaterThan(car.massG);
    expect(ranges.dragN.min).toBeLessThan(car.dragN);
    expect(ranges.dragN.max).toBeGreaterThan(car.dragN);
  });
});
