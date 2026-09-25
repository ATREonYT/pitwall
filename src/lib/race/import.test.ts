import { describe, expect, it } from "vitest";
import { parseRunsCsv } from "@/lib/race/import";

describe("importing runs from a timing file", () => {
  it("reads a header in any order and wording", () => {
    const { runs, skipped } = parseRunsCsv("Run,Lane,Race time (s),Reaction,Comment\n1,1,1.203,0.171,\n2,2,1.198 s,0.165,New box\n3,1,DNF,,Jumped the line\n");
    expect(runs).toEqual([
      { timeS: 1.203, reactionS: 0.171, lane: "1", note: "" },
      { timeS: 1.198, reactionS: 0.165, lane: "2", note: "New box" },
    ]);
    expect(skipped).toBe(1);
  });

  it("takes the first race time on each line when there is no header", () => {
    const { runs } = parseRunsCsv("1\t1.211\n2\t1.205\n");
    expect(runs.map((run) => run.timeS)).toEqual([1.211, 1.205]);
  });

  it("reads decimal commas where the separator is a semicolon", () => {
    const { runs } = parseRunsCsv("tijd;reactie\n1,203;0,172\n");
    expect(runs[0]).toMatchObject({ timeS: 1.203 });
  });

  it("keeps quoted notes whole and never guesses at times outside the gate's range", () => {
    const { runs, skipped } = parseRunsCsv('time,note\n1.21,"Guides, rear reseated"\n12.1,typo\n0.2,false start\n');
    expect(runs).toEqual([{ timeS: 1.21, reactionS: null, lane: "", note: "Guides, rear reseated" }]);
    expect(skipped).toBe(2);
  });

  it("reads the cartridge's mass when the file weighs them, and drops a weight no cartridge has", () => {
    const { runs } = parseRunsCsv("time,cartridge (g)\n1.203,29.1 g\n1.207,3\n");
    expect(runs.map((run) => run.cartridgeG)).toEqual([29.1, null]);
    expect(parseRunsCsv("time\n1.2\n").runs[0]).not.toHaveProperty("cartridgeG");
  });

  it("returns nothing for an empty file", () => {
    expect(parseRunsCsv("")).toEqual({ runs: [], skipped: 0 });
  });
});
