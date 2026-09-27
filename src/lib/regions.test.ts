import { describe, expect, it } from "vitest";
import { isCountryCode, regionOptions } from "@/lib/regions";

describe("regionOptions", () => {
  const options = regionOptions();
  const codes = new Set(options.map((option) => option.code));

  it("returns the world's countries with ISO alpha-2 codes", () => {
    expect(options.length).toBeGreaterThan(200);
    for (const code of ["IL", "GB", "US", "DE", "AU", "AE"]) expect(codes.has(code)).toBe(true);
    expect(options.find((option) => option.code === "IL")?.name).toBe("Israel");
  });

  it("leaves out pseudo-regions and retired codes, so no country is listed twice", () => {
    for (const code of ["EU", "UN", "ZZ", "QO", "UK", "SU", "YU", "DD", "FX", "ZR"]) expect(codes.has(code)).toBe(false);
    const names = options.map((option) => option.name);
    expect(new Set(names).size).toBe(names.length);
    expect(options.filter((option) => option.name === "United Kingdom").map((option) => option.code)).toEqual(["GB"]);
    expect(options.filter((option) => option.name === "Germany").map((option) => option.code)).toEqual(["DE"]);
  });

  it("accepts only the codes it offers", () => {
    expect(isCountryCode("GB")).toBe(true);
    expect(isCountryCode("XK")).toBe(true);
    expect(isCountryCode("UK")).toBe(false);
    expect(isCountryCode("QQ")).toBe(false);
    for (const option of options) expect(isCountryCode(option.code)).toBe(true);
  });

  it("is sorted by name", () => {
    const names = options.map((option) => option.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
  });
});
