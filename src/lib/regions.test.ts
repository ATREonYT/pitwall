import { describe, expect, it } from "vitest";
import { regionOptions } from "@/lib/regions";

describe("regionOptions", () => {
  const options = regionOptions();
  const codes = new Set(options.map((option) => option.code));

  it("returns the world's countries with ISO alpha-2 codes", () => {
    expect(options.length).toBeGreaterThan(200);
    for (const code of ["IL", "GB", "US", "DE", "AU", "AE"]) expect(codes.has(code)).toBe(true);
    expect(options.find((option) => option.code === "IL")?.name).toBe("Israel");
  });

  it("leaves out pseudo-regions", () => {
    for (const code of ["EU", "UN", "ZZ", "QO"]) expect(codes.has(code)).toBe(false);
  });

  it("is sorted by name", () => {
    const names = options.map((option) => option.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
  });
});
