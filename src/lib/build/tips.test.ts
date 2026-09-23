// @vitest-environment node
import { describe, expect, it } from "vitest";
import { sourceName, tipOfTheDay, TIPS, tipsForPart, tipsForTriggers } from "@/lib/build/tips";
import { messages } from "@/lib/messages";

describe("the tips", () => {
  it("each has words, and none quotes the competition or a source that names it", () => {
    const items = messages.tips.items as Record<string, { title: string; body: string }>;
    for (const tip of TIPS) {
      expect(items[tip.id], tip.id).toBeDefined();
      expect(items[tip.id]!.body.length).toBeGreaterThan(20);
      if (tip.source) expect(tip.source.toLowerCase()).not.toMatch(/f1|stem-?racing|stemracing/);
    }
    expect(Object.keys(items).sort()).toEqual(TIPS.map((tip) => tip.id).sort());
  });

  it("gives a part the tips about it at the stage it is at, the specific ones first", () => {
    const tips = tipsForPart({ kind: "wheels", stage: "make", waiting: null, done: false });
    expect(tips.length).toBeGreaterThan(0);
    for (const tip of tips) expect(tip.stages === "any" || tip.stages.includes("make")).toBe(true);
    expect(tips[0]!.kinds).not.toBe("any");
    expect(tipsForPart({ kind: "wheels", stage: "make", waiting: null, done: true })).toEqual([]);
  });

  it("brings the printing tips forward while a part waits on the printer", () => {
    const tips = tipsForPart({ kind: "frontWing", stage: "make", waiting: { on: "print", days: 1 }, done: false }, 2);
    expect(tips.every((tip) => tip.triggers?.includes("printing"))).toBe(true);
  });

  it("answers the team's numbers with the tips about them", () => {
    expect(tipsForTriggers(["looseRuns"]).map((tip) => tip.id)).toContain("wheelSpin");
    // One for each thing the numbers show before a second for any of them.
    const mixed = tipsForTriggers(["looseRuns", "overMass", "slowStart"]);
    expect(mixed.map((tip) => tip.triggers?.[0])).toEqual(["looseRuns", "overMass", "slowStart"]);
    expect(tipsForTriggers(["slowStart"]).map((tip) => tip.id)).toEqual(["startPractise"]);
    expect(tipsForTriggers([])).toEqual([]);
  });

  it("turns over the tip of the day, and has none for someone with no parts", () => {
    const parts = [{ kind: "wheels" as const, stage: "finish" as const, waiting: null, done: false }];
    const first = tipOfTheDay(parts, 0);
    const next = tipOfTheDay(parts, 1);
    expect(first).not.toBeNull();
    expect(next?.id).not.toBe(first?.id);
    expect(tipOfTheDay([], 3)).toBeNull();
  });

  it("names a source by its site", () => {
    expect(sourceName("https://www.hubs.com/knowledge-base/x")).toBe("hubs.com");
    expect(sourceName("https://archive-media.formlabs.com/upload/guide.pdf")).toBe("formlabs.com");
  });
});
