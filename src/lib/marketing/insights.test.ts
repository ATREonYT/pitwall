import { describe, expect, it } from "vitest";
import { byKind, cadence, engagementRate, growth, nudges, phaseProgress, sponsorDelivery } from "@/lib/marketing/insights";
import { exampleSeason } from "@/lib/season/example";

const season = exampleSeason();
const channel = season.marketing.channels[0]!;

describe("growth", () => {
  it("reads the latest week and the gain over the one before", () => {
    const g = growth(channel, 500);
    expect(g.followers).toBe(268);
    expect(g.gained).toBe(35);
  });
  it("projects the target from the average rate, rounded up to whole weeks", () => {
    const g = growth(channel, 500);
    expect(g.perWeek).toBeCloseTo(41.2, 1);
    expect(g.weeksToTarget).toBe(6);
  });
  it("says nothing about a target already met", () => {
    expect(growth(channel, 200).weeksToTarget).toBeNull();
  });
  it("survives a channel with no figures", () => {
    expect(growth({ id: "x", name: "x", handle: "", weeks: [] }, 500)).toEqual({ followers: 0, gained: 0, perWeek: 0, weeksToTarget: null });
  });
});

describe("engagement and kinds", () => {
  it("is interactions over reach, and zero when nobody was reached", () => {
    expect(engagementRate({ week: 1, followers: 0, reach: 200, posts: 1, interactions: 30 })).toBeCloseTo(0.15);
    expect(engagementRate({ week: 1, followers: 0, reach: 0, posts: 0, interactions: 0 })).toBe(0);
  });
  it("ranks kinds by mean reach and only counts posts with their figures back", () => {
    const kinds = byKind(season.marketing.posts);
    expect(kinds[0]!.kind).toBe("behind");
    expect(kinds.find((entry) => entry.kind === "build")?.posts).toBe(2);
    expect(kinds.find((entry) => entry.kind === "event")).toBeUndefined();
  });
});

describe("cadence", () => {
  it("counts the weeks that fell short of the promise", () => {
    const pace = cadence(channel, 3);
    expect(pace.promised).toBe(3);
    expect(pace.short).toEqual([1, 5]);
    expect(pace.actual).toBeCloseTo(2.7, 1);
  });
});

describe("sponsors", () => {
  it("puts the sponsor who has paid and is still owed something first", () => {
    const rows = sponsorDelivery(season);
    expect(rows[0]!.owed).toBe(true);
    expect(rows[0]!.sponsor.stage).toBe("received");
    expect(rows.every((row) => row.sponsor.stage !== "prospect" && row.sponsor.stage !== "contacted")).toBe(true);
  });
});

describe("the plan and the nudges", () => {
  it("scores every phase", () => {
    const phases = phaseProgress(season);
    expect(phases.map((phase) => phase.phase)).toEqual(["awareness", "engagement", "sponsorship", "event"]);
    expect(phases[0]).toEqual({ phase: "awareness", done: 2, total: 2 });
  });
  it("names the evidence for each next step", () => {
    const list = nudges(season, 500);
    expect(list.find((nudge) => nudge.kind === "cadence")).toEqual({ kind: "cadence", weeks: [1, 5] });
    expect(list.find((nudge) => nudge.kind === "sponsorOwed")).toBeTruthy();
    expect(list.find((nudge) => nudge.kind === "bestKind")).toEqual({ kind: "bestKind", postKind: "build" });
    expect(list.find((nudge) => nudge.kind === "unowned")).toEqual({ kind: "unowned", count: 1 });
  });
});
