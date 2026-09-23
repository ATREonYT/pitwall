// @vitest-environment node
import { describe, expect, it } from "vitest";
import { workSample } from "@/lib/build/sample";

describe("the fortnight of work the site draws", () => {
  it("is fourteen days of the sample team's own log, with some work in it", () => {
    const week = workSample();
    expect(week).toHaveLength(14);
    expect(week.every((minutes) => minutes >= 0)).toBe(true);
    expect(week.reduce((sum, minutes) => sum + minutes, 0)).toBeGreaterThan(300);
  });
});
