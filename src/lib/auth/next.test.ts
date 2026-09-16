import { describe, expect, it } from "vitest";
import { DEFAULT_NEXT, safeNext } from "@/lib/auth/next";

describe("safeNext", () => {
  it("keeps paths on this site", () => {
    expect(safeNext("/app/plan")).toBe("/app/plan");
    expect(safeNext("/app/chat?c=1")).toBe("/app/chat?c=1");
  });

  it("refuses anything that could leave the site", () => {
    for (const bad of [null, undefined, "", "https://evil.example", "//evil.example", "/\\evil.example", "app/plan", "/a\nb"]) {
      expect(safeNext(bad)).toBe(DEFAULT_NEXT);
    }
  });
});
