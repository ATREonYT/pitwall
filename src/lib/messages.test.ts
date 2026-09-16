import { describe, expect, it } from "vitest";
import { fill, messages } from "@/lib/messages";

describe("messages", () => {
  it("fills placeholders and leaves unknown ones alone", () => {
    expect(fill("Hi {name}, {missing}", { name: "Alex" })).toBe("Hi Alex, {missing}");
  });

  it("never uses an exclamation mark (DESIGN.md §6)", () => {
    expect(JSON.stringify(messages)).not.toContain("!");
  });
});
