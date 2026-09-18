import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Alex's rule (18 Sep 2026): the product is made for school racing teams but is independent, so no
 * user-facing string may name the competition or the motorsport it is modelled on.
 */
describe("user-facing strings", () => {
  it("never name the competition or the motorsport", () => {
    const text = readFileSync(join(process.cwd(), "src/messages/en.json"), "utf8");
    expect(text).not.toMatch(/STEM Racing/i);
    expect(text).not.toMatch(/Formula (1|One)/i);
    expect(text).not.toMatch(/\bF1\b/);
  });
});
