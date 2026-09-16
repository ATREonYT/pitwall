import { describe, expect, it } from "vitest";
import { defaultSeasonLabel } from "@/lib/season";

describe("defaultSeasonLabel", () => {
  it("starts a season in September", () => {
    expect(defaultSeasonLabel(new Date("2026-09-16T00:00:00Z"))).toBe("2026-27");
    expect(defaultSeasonLabel(new Date("2026-12-31T00:00:00Z"))).toBe("2026-27");
  });

  it("keeps the previous autumn's season until August", () => {
    expect(defaultSeasonLabel(new Date("2027-03-01T00:00:00Z"))).toBe("2026-27");
    expect(defaultSeasonLabel(new Date("2027-08-31T00:00:00Z"))).toBe("2026-27");
  });

  it("pads the second year across a century", () => {
    expect(defaultSeasonLabel(new Date("2099-10-01T00:00:00Z"))).toBe("2099-00");
  });
});
