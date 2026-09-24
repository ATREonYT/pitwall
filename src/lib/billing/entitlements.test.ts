import { describe, expect, it } from "vitest";
import { gate, leversShown, pairOpens, usageOf, versionOpens } from "@/lib/billing/entitlements";
import { FREE_LIMITS, FREE_PLAN, PRO_LIMITS, canBuy, formatPrice, isPro, type TeamPlan } from "@/lib/billing/plans";
import { exampleSeason } from "@/lib/season/example";

const PRO: TeamPlan = { key: "pro", status: "active", renews: "2027-09-01", via: "card" };
const versions = [{ id: "v4" }, { id: "v3" }, { id: "v2" }, { id: "v1" }];

describe("plans", () => {
  it("counts Pro as Pro while it is paid or being retried, and not once it is cancelled", () => {
    expect(isPro(PRO)).toBe(true);
    expect(isPro({ ...PRO, status: "past_due" })).toBe(true);
    expect(isPro({ ...PRO, status: "canceled" })).toBe(false);
    expect(isPro(FREE_PLAN)).toBe(false);
  });

  it("lets only the supervising adult buy", () => {
    expect(canBuy("teacher")).toBe(true);
    expect(canBuy("manager")).toBe(false);
    expect(canBuy("member")).toBe(false);
    expect(canBuy(null)).toBe(false);
  });

  it("writes prices the way a British price is written", () => {
    expect(formatPrice(900)).toBe("£9");
    expect(formatPrice(6900)).toBe("£69");
    expect(formatPrice(1250)).toBe("£12.50");
  });
});

describe("what a free team can do", () => {
  const usage = usageOf(exampleSeason());

  it("reads usage off the team's own data", () => {
    const season = exampleSeason();
    expect(usage.versions).toBe(season.versions.length);
    expect(usage.packs).toBe(season.exports.length);
    expect(usageOf(season, 7).questions).toBe(7);
  });

  it("opens the newest car versions in 3D and keeps the history for Pro", () => {
    expect(versions.slice(0, FREE_LIMITS.versions3d).every((version) => versionOpens(FREE_PLAN, versions, version.id))).toBe(true);
    expect(versionOpens(FREE_PLAN, versions, "v1")).toBe(false);
    expect(versionOpens(PRO, versions, "v1")).toBe(true);
    expect(versionOpens(FREE_PLAN, versions, "missing")).toBe(false);
  });

  it("compares the newest version with the one before it, either way round, and nothing else", () => {
    expect(pairOpens(FREE_PLAN, versions, "v3", "v4")).toBe(true);
    expect(pairOpens(FREE_PLAN, versions, "v4", "v3")).toBe(true);
    expect(pairOpens(FREE_PLAN, versions, "v2", "v4")).toBe(false);
    expect(pairOpens(PRO, versions, "v1", "v4")).toBe(true);
  });

  it("shows the top lever and keeps the rest of the ranking for Pro", () => {
    expect(leversShown(FREE_PLAN, 3)).toBe(FREE_LIMITS.levers);
    expect(leversShown(FREE_PLAN, 0)).toBe(0);
    expect(leversShown(PRO, 3)).toBe(3);
  });

  it("counts packs and questions down to the limit, then closes with what the limit was", () => {
    expect(gate(FREE_PLAN, "exportPacks", { versions: 0, packs: 0, questions: 0 })).toEqual({ open: true, left: FREE_LIMITS.packs });
    expect(gate(FREE_PLAN, "exportPacks", { versions: 0, packs: FREE_LIMITS.packs, questions: 0 })).toEqual({ open: false, limit: FREE_LIMITS.packs, used: FREE_LIMITS.packs });
    expect(gate(FREE_PLAN, "engineer", { versions: 0, packs: 0, questions: FREE_LIMITS.questions - 1 })).toEqual({ open: true, left: 1 });
    expect(gate(FREE_PLAN, "engineer", { versions: 0, packs: 0, questions: FREE_LIMITS.questions })).toMatchObject({ open: false });
  });

  it("keeps the Pro-only features closed on Free and open on Pro", () => {
    for (const feature of ["carHistory", "compareVersions", "raceLevers", "whatIf"] as const) {
      expect(gate(FREE_PLAN, feature, usage).open, feature).toBe(false);
      expect(gate(PRO, feature, usage).open, feature).toBe(true);
    }
  });

  it("still bounds the race engineer on Pro, to keep its cost in hand", () => {
    expect(gate(PRO, "engineer", { versions: 0, packs: 0, questions: PRO_LIMITS.questions - 1 })).toEqual({ open: true, left: 1 });
    expect(gate(PRO, "engineer", { versions: 0, packs: 0, questions: PRO_LIMITS.questions }).open).toBe(false);
  });
});
