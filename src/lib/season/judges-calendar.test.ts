import { beforeEach, describe, expect, it } from "vitest";
import { beyondFollowers } from "@/lib/marketing/insights";
import { pageLimit } from "@/lib/portfolio/limits";
import { applyRows, diffSeasons } from "@/lib/season/persist";
import { blankSeason } from "@/lib/season/blank";
import { sponsorTotals } from "@/lib/season/derive";
import { exampleSeason } from "@/lib/season/example";
import { BLANK_COVER, coverGaps, jobsOf, normalizeCover } from "@/lib/season/jobs";
import { useSeason } from "@/lib/season/store";
import type { Post } from "@/lib/season/types";
import { rulesetById } from "@/lib/spec/rulesets";
import { teamRuleset } from "@/lib/spec/team";

const blank = () => blankSeason({ team: { id: "t", name: "North Star Racing", className: "development", inviteCode: "ABCDEF", fundraisingTarget: null }, members: [], me: "u", today: "2026-09-25" });

describe("portfolio page limits", () => {
  const final = rulesetById("final-2026")!;
  const entry = rulesetById("entry-2025-26")!;

  it("come from the rule set where the rules found give one", () => {
    expect(pageLimit({ section: "enterprise", pages: 0 }, final)).toEqual({ pages: 12, source: "rules" });
    expect(pageLimit({ section: "project_management", pages: 7 }, final)).toEqual({ pages: 5, source: "rules" });
  });

  it("give way to the team's own figure, and fall back to it where the rule set says nothing", () => {
    expect(pageLimit({ section: "enterprise", pages: 10, pagesByTeam: true }, final)).toEqual({ pages: 10, source: "team" });
    expect(pageLimit({ section: "design_engineering", pages: 11 }, final)).toEqual({ pages: 11, source: "team" });
  });

  it("are unknown rather than invented when nobody has one", () => {
    expect(pageLimit({ section: "design_engineering", pages: 0 }, entry)).toBeNull();
    // A new team's portfolios carry no page limit of the sample's own.
    const season = blank();
    expect(season.portfolios.every((portfolio) => portfolio.pages === 0)).toBe(true);
    expect(pageLimit(season.portfolios.find((portfolio) => portfolio.section === "enterprise")!, teamRuleset(season))).toEqual({ pages: 5, source: "rules" });
  });
});

describe("the five jobs", () => {
  const sample = exampleSeason();

  it("say which jobs have nobody behind them", () => {
    expect(coverGaps(sample.cover, sample.members)).toEqual({ unheld: [], noBackup: ["graphics", "resources"], same: [] });
    expect(jobsOf(sample.cover, "u-alex")).toEqual(["manager", "resources"]);
  });

  it("count a holder who left the team as nobody, and a holder backing themself up as no backup", () => {
    const cover = sample.cover.map((entry) => (entry.job === "design" ? { ...entry, holderId: "u-gone" } : entry.job === "manager" ? { ...entry, backupId: "u-alex" } : entry));
    const gaps = coverGaps(cover, sample.members);
    expect(gaps.unheld).toEqual(["design"]);
    expect(gaps.noBackup).toContain("manager");
    expect(gaps.same).toEqual([{ job: "manager", memberId: "u-alex" }]);
  });

  it("start empty for a new team and survive whatever an older workspace stored", () => {
    expect(blank().cover).toEqual(BLANK_COVER);
    expect(normalizeCover([{ job: "design", holderId: "u-noa", backupId: 4 }, "junk"]).find((entry) => entry.job === "design")).toEqual({ job: "design", holderId: "u-noa", backupId: null });
    expect(normalizeCover(undefined)).toEqual(BLANK_COVER);
  });

  it("are saved with the workspace", () => {
    const before = blank();
    const cover = before.cover.map((entry) => (entry.job === "design" ? { ...entry, holderId: "u-noa" } : entry));
    const changes = diffSeasons(before, { ...before, cover });
    expect(changes).toEqual([{ kind: "cover", id: "_", data: { value: cover } }]);
    expect(applyRows(before, changes.map((change) => ({ ...change, seq: 1 }))).cover).toEqual(cover);
  });
});

describe("money and marketing the judges ask about", () => {
  it("counts support in kind next to cash, from sponsors who said yes", () => {
    const season = exampleSeason();
    expect(sponsorTotals(season)).toMatchObject({ raised: 800, pledged: 1200, inKind: 120 });
  });

  it("works out how far past its followers the team reaches", () => {
    const posts = exampleSeason().marketing.posts;
    const beyond = beyondFollowers(posts)!;
    expect(beyond.count).toBe(5);
    expect(beyond.averagePct).toBe(47);
    expect(beyond.best?.id).toBe("p-5");
    expect(beyondFollowers(posts.map((post): Post => ({ ...post, nonFollowerPct: undefined })))).toBeNull();
  });
});

describe("in the store", () => {
  beforeEach(() => useSeason.getState().reset());

  it("hands out a job and logs it, and sets a page limit from the team's rules", () => {
    useSeason.getState().setJobCover("graphics", { backupId: "u-maya" });
    expect(useSeason.getState().season.cover.find((entry) => entry.job === "graphics")?.backupId).toBe("u-maya");
    expect(useSeason.getState().season.activity[0]?.text).toContain("Maya");
    useSeason.getState().setPortfolioPages("en", 10);
    expect(useSeason.getState().season.portfolios.find((portfolio) => portfolio.key === "en")).toMatchObject({ pages: 10, pagesByTeam: true });
    useSeason.getState().setPortfolioPages("en", null);
    expect(useSeason.getState().season.portfolios.find((portfolio) => portfolio.key === "en")).toMatchObject({ pages: 0, pagesByTeam: false });
  });

  it("prices a sponsor's support in kind, and records a post's reach past the followers", () => {
    useSeason.getState().updateSponsor("s-5", { inKindValue: 90 });
    expect(useSeason.getState().season.sponsors.find((sponsor) => sponsor.id === "s-5")?.inKindValue).toBe(90);
    useSeason.getState().setPostFigures("p-1", { reach: 700, interactions: 60, nonFollowerPct: 30 });
    expect(useSeason.getState().season.marketing.posts.find((post) => post.id === "p-1")).toMatchObject({ reach: 700, nonFollowerPct: 30 });
  });
});

describe("the wheel change", () => {
  beforeEach(() => useSeason.getState().reset());

  it("logs a timed change for whoever is signed in, newest first, to a tenth", () => {
    useSeason.getState().logWheelChange(48.26);
    const [latest] = useSeason.getState().season.wheelChanges;
    expect(latest).toMatchObject({ memberId: "u-alex", seconds: 48.3 });
    expect(useSeason.getState().season.activity[0]?.text).toContain("48.3 s");
  });

  it("is saved with the workspace", () => {
    const before = blank();
    const wheelChanges = [{ id: "wc-1", memberId: "u", seconds: 55.1, at: 1 }];
    const changes = diffSeasons(before, { ...before, wheelChanges });
    expect(applyRows(before, changes.map((change) => ({ ...change, seq: 1 }))).wheelChanges).toEqual(wheelChanges);
  });
});
