import { describe, expect, it } from "vitest";
import { carName } from "@/lib/car/names";
import { daysAgoOf, whenText } from "@/lib/season/when";

describe("how long ago", () => {
  const now = new Date(2026, 8, 24, 18, 0).getTime();
  it("counts calendar days, so last night is yesterday however few hours ago", () => {
    expect(daysAgoOf(new Date(2026, 8, 24, 9, 0).getTime(), now)).toBe(0);
    expect(daysAgoOf(new Date(2026, 8, 23, 23, 30).getTime(), now)).toBe(1);
    expect(daysAgoOf(now + 60_000, now)).toBe(0);
  });

  it("says minutes and hours today, then days, then the date", () => {
    expect(whenText(now - 20_000, now)).toBe("Just now");
    expect(whenText(now - 5 * 60_000, now)).toBe("5 min ago");
    expect(whenText(now - 3 * 3_600_000, now)).toBe("3 h ago");
    expect(whenText(new Date(2026, 8, 23, 12, 0).getTime(), now)).toBe("Yesterday");
    expect(whenText(new Date(2026, 8, 20, 12, 0).getTime(), now)).toBe("4 days ago");
    expect(whenText(new Date(2026, 7, 1, 12, 0).getTime(), now)).toBe("1 Aug");
  });
});

describe("car names", () => {
  it("letters a lettered car and leaves a named one as it is", () => {
    expect(carName("A")).toBe("Car A");
    expect(carName(" B ")).toBe("Car B");
    expect(carName("Display")).toBe("Display");
  });
});
