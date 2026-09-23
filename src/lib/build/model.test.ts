// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUILD_STAGES, carProgress, momentum, nextStage, partProgress, partsFor, slowest, stalled, stagesFor, thisWeek, unowned, waiting } from "@/lib/build/model";
import type { BuildLogEntry, BuildPart } from "@/lib/season/types";

const part = (overrides: Partial<BuildPart>): BuildPart => ({ id: "p", name: "Part", kind: "other", count: 1, process: "print", stage: "design", done: false, ownerId: null, next: "", waiting: null, stuck: "", massG: null, idleDays: 0, ...overrides });

describe("the build path", () => {
  it("takes a made part every step, and a bought one only the steps that apply", () => {
    expect(stagesFor("cnc")).toEqual(BUILD_STAGES);
    expect(stagesFor("bought")).not.toContain("cad");
    expect(stagesFor("bought")).not.toContain("finish");
    expect(nextStage(part({ process: "bought", stage: "design" }))).toBe("check");
    expect(nextStage(part({ process: "print", stage: "design" }))).toBe("cad");
    expect(nextStage(part({ process: "print", stage: "test" }))).toBeNull();
  });

  it("counts progress along the part's own path, and a finished part as whole", () => {
    expect(partProgress(part({ stage: "design" }))).toBe(0);
    expect(partProgress(part({ stage: "make" }))).toBeCloseTo(3 / 7, 6);
    expect(partProgress(part({ stage: "test", done: true }))).toBe(1);
    // A bought part sitting at a stage its path skips reads as the next step it does take.
    expect(partProgress(part({ process: "bought", stage: "cad" }))).toBeCloseTo(1 / 5, 6);
  });

  it("sums the car: parts at each stage, parts done, and how far along it is", () => {
    const parts = [part({ id: "a", stage: "make" }), part({ id: "b", stage: "make" }), part({ id: "c", stage: "test", done: true })];
    const progress = carProgress(parts);
    expect(progress.done).toBe(1);
    expect(progress.total).toBe(3);
    expect(progress.byStage.make).toBe(2);
    expect(progress.byStage.test).toBe(0);
    expect(progress.share).toBeCloseTo((3 / 7 + 3 / 7 + 1) / 3, 6);
    expect(carProgress([]).share).toBe(0);
  });
});

describe("what needs attention", () => {
  const parts = [
    part({ id: "wing", stage: "finish", ownerId: "u-noa", idleDays: 1 }),
    part({ id: "body", stage: "make", ownerId: "u-maya", waiting: { on: "machine", days: 3 } }),
    part({ id: "halo", stage: "cad", ownerId: null, idleDays: 9 }),
    part({ id: "helmet", stage: "cad", ownerId: "u-dan", idleDays: 2 }),
    part({ id: "wheels", stage: "test", done: true, ownerId: "u-maya" }),
  ];

  it("finds the slowest part, then the one left alone longest", () => {
    expect(slowest(parts)?.id).toBe("halo");
    expect(slowest([part({ done: true })])).toBeNull();
  });

  it("lists parts waiting outside the team, parts nobody has and parts that stalled", () => {
    expect(waiting(parts).map((entry) => entry.id)).toEqual(["body"]);
    expect(unowned(parts).map((entry) => entry.id)).toEqual(["halo"]);
    expect(stalled(parts).map((entry) => entry.id)).toEqual(["halo"]);
  });

  it("gives a person their open parts, least advanced first", () => {
    expect(partsFor(parts, "u-maya").map((entry) => entry.id)).toEqual(["body"]);
    expect(partsFor([...parts, part({ id: "nose", stage: "design", ownerId: "u-noa" })], "u-noa").map((entry) => entry.id)).toEqual(["nose", "wing"]);
  });
});

describe("momentum", () => {
  const log: BuildLogEntry[] = [
    { id: "1", memberId: "u-noa", partId: null, daysAgo: 0, minutes: 40, text: "", moved: null },
    { id: "2", memberId: "u-maya", partId: null, daysAgo: 0, minutes: 20, text: "", moved: null },
    { id: "3", memberId: "u-noa", partId: null, daysAgo: 3, minutes: 90, text: "", moved: null },
    { id: "4", memberId: "u-dan", partId: null, daysAgo: 9, minutes: 30, text: "", moved: null },
  ];

  it("adds the work up day by day, oldest first, with quiet days left at zero", () => {
    const days = momentum(log, 14);
    expect(days).toHaveLength(14);
    expect(days[13]).toEqual({ daysAgo: 0, minutes: 60, people: 2 });
    expect(days[10]).toEqual({ daysAgo: 3, minutes: 90, people: 1 });
    expect(days[12]!.minutes).toBe(0);
  });

  it("sums the last seven days", () => {
    expect(thisWeek(log)).toEqual({ minutes: 150, people: 2, entries: 3 });
  });
});
