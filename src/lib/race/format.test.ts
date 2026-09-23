// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseSeconds, RACE_TIME_RANGE, secs, within } from "@/lib/race/format";

describe("race time formatting", () => {
  it("shows times to the thousandth, as the gate does", () => {
    expect(secs(1.2)).toBe("1.200");
    expect(secs(0.0475)).toBe("0.048");
    expect(secs(Number.NaN)).toBe("–");
  });

  it("reads a time typed however the gate was read", () => {
    expect(parseSeconds("1.204")).toBe(1.204);
    expect(parseSeconds(" 1,204 ")).toBe(1.204);
    expect(parseSeconds("1.204 s")).toBe(1.204);
    expect(parseSeconds(".172")).toBe(0.172);
    expect(parseSeconds("")).toBeNull();
    expect(Number.isNaN(parseSeconds("fast"))).toBe(true);
    expect(Number.isNaN(parseSeconds("1.2.3"))).toBe(true);
  });

  it("keeps a race time inside what a car of the class can do", () => {
    expect(within(parseSeconds("1.204"), RACE_TIME_RANGE)).toBe(true);
    expect(within(parseSeconds("1204"), RACE_TIME_RANGE)).toBe(false);
    expect(within(parseSeconds(""), RACE_TIME_RANGE)).toBe(false);
  });
});
