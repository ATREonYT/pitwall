import { describe, expect, it } from "vitest";
import { ballastFor, minMassG } from "@/lib/car/engineering";
import { messages } from "@/lib/messages";
import { applyRows, diffSeasons } from "@/lib/season/persist";
import { blankSeason } from "@/lib/season/blank";
import { exampleSeason } from "@/lib/season/example";
import type { TeamRules } from "@/lib/season/types";
import { defaultRuleset, RULESETS, ruleClassOf, ruleLabel, rulesetById } from "@/lib/spec/rulesets";
import { normalizeTeamRules, NO_TEAM_RULES, overriddenKeys, resolveRuleset, teamRuleset } from "@/lib/spec/team";

const season = (className: string, rules: TeamRules = NO_TEAM_RULES) => ({ team: { ...exampleSeason().team, className }, rules });

describe("the rule sets", () => {
  it("have unique ids, unique rule keys and copy for every rule", () => {
    expect(new Set(RULESETS.map((set) => set.id)).size).toBe(RULESETS.length);
    for (const set of RULESETS) {
      expect(new Set(set.rules.map((rule) => rule.key)).size).toBe(set.rules.length);
      for (const rule of set.rules) {
        expect(rule.label).toBeTruthy();
        expect(ruleLabel(rule.key)).toBe(rule.label);
      }
      expect(set.name).toBeTruthy();
      expect(set.basis).toBeTruthy();
      // Nothing ships as checked: a team confirms its own copy (O3).
      expect(set.unverified).toBe(true);
    }
  });

  it("follow the researched minimum masses and bands", () => {
    expect(minMassG(rulesetById("final-2026")!)).toBe(48);
    expect(minMassG(rulesetById("professional-2025-26")!)).toBe(50);
    expect(minMassG(rulesetById("development-2025-26")!)).toBe(60);
    expect(minMassG(rulesetById("development-2026-27")!)).toBe(80);
    expect(minMassG(rulesetById("entry-2025-26")!)).toBeNull();
  });

  it("put a class's newest set first, and read any class name", () => {
    expect(defaultRuleset("Development").id).toBe("development-2026-27");
    expect(defaultRuleset("professional").id).toBe("final-2026");
    expect(defaultRuleset("Entry").id).toBe("entry-2025-26");
    expect(ruleClassOf("something else")).toBe("development");
  });

  it("names a rule from a record even when it is no longer in the set", () => {
    expect(ruleLabel("halo_notch_mm")).toBe(messages.spec.rules.halo_notch_mm.label);
    expect(ruleLabel("gone_mm")).toBe("gone_mm");
  });
});

describe("a team's own rules", () => {
  it("follow the class until the team picks a set", () => {
    expect(teamRuleset(season("Development")).id).toBe("development-2026-27");
    expect(teamRuleset(season("Development", { ...NO_TEAM_RULES, rulesetId: "development-2025-26" })).id).toBe("development-2025-26");
  });

  it("lay the team's figures over the set's, and take a limit away when asked", () => {
    const rules: TeamRules = { rulesetId: "final-2026", overrides: { "final-2026": { mass_g: { min: 50, penalty: 5, clause: "T2.1a" }, height_mm: { max: null } } }, confirmed: null };
    const ruleset = resolveRuleset(rules, "Professional");
    const mass = ruleset.rules.find((rule) => rule.key === "mass_g");
    expect(mass).toMatchObject({ min: 50, penaltyPerUnit: 5, sourceClause: "T2.1a" });
    expect(ruleset.rules.find((rule) => rule.key === "height_mm")).not.toHaveProperty("max");
    expect([...overriddenKeys(rules, rulesetById("final-2026")!)].sort()).toEqual(["height_mm", "mass_g"]);
    // The set itself is untouched.
    expect(rulesetById("final-2026")!.rules.find((rule) => rule.key === "mass_g")).toMatchObject({ min: 48, penaltyPerUnit: 10 });
  });

  it("keep one set's figures apart from another's", () => {
    const rules: TeamRules = { rulesetId: "development-2025-26", overrides: { "final-2026": { mass_g: { min: 50 } } }, confirmed: null };
    expect(minMassG(resolveRuleset(rules, "Development"))).toBe(60);
  });

  it("are no longer unverified once checked, and only for the set that was checked", () => {
    const confirmed = { rulesetId: "final-2026", byId: "u-alex", at: 1, document: "Technical regulations, issue 1" };
    expect(resolveRuleset({ ...NO_TEAM_RULES, rulesetId: "final-2026", confirmed }, "Professional").unverified).toBe(false);
    expect(resolveRuleset({ ...NO_TEAM_RULES, rulesetId: "professional-2025-26", confirmed }, "Professional").unverified).toBe(true);
  });

  it("give the same object back while nothing changes, so screens can memoise", () => {
    const one = season("Professional");
    expect(teamRuleset(one)).toBe(teamRuleset(one));
  });

  it("survive whatever an older workspace stored", () => {
    expect(normalizeTeamRules(undefined)).toEqual(NO_TEAM_RULES);
    expect(normalizeTeamRules({ rulesetId: "gone", overrides: [], confirmed: { document: 1 } })).toEqual(NO_TEAM_RULES);
    expect(normalizeTeamRules({ rulesetId: "final-2026", overrides: { "final-2026": { mass_g: { min: 49 } }, bad: 3 } }).overrides).toEqual({ "final-2026": { mass_g: { min: 49 } } });
  });

  it("are saved with the team's workspace and read back", () => {
    const blank = blankSeason({ team: { id: "t", name: "North Star Racing", className: "development", inviteCode: "ABCDEF", fundraisingTarget: null }, members: [], me: "u", today: "2026-09-25" });
    expect(blank.rules).toEqual(NO_TEAM_RULES);
    const rules: TeamRules = { rulesetId: "development-2025-26", overrides: { "development-2025-26": { mass_g: { min: 61 } } }, confirmed: { rulesetId: "development-2025-26", byId: "u", at: 5, document: "Issue 2" } };
    const changes = diffSeasons(blank, { ...blank, rules });
    expect(changes).toEqual([{ kind: "rules", id: "_", data: rules }]);
    const back = applyRows(blank, changes.map((change) => ({ ...change, seq: 1 })));
    expect(back.rules).toEqual(rules);
    expect(minMassG(teamRuleset(back))).toBe(61);
  });
});

describe("ballast", () => {
  const final = rulesetById("final-2026")!;
  const development = rulesetById("development-2025-26")!;

  it("says nothing for a car with room to spare", () => {
    expect(ballastFor(final, 49.1)).toBeNull();
  });

  it("tops a car inside the scales' margin up to it", () => {
    expect(ballastFor(final, 48.1)).toMatchObject({ shortG: 0, addG: 0.1, toG: 48.2 });
  });

  it("works out what a light car needs, and what arriving short would cost", () => {
    // 1.3 g short: 1.5 g takes it to 48.2 g; scrutineers would add 2.6 g and take 20 points.
    expect(ballastFor(final, 46.7)).toEqual({ shortG: 1.3, addG: 1.5, toG: 48.2, scrutineerG: 2.6, penalty: 20, priced: true });
    expect(ballastFor(development, 58.6)).toMatchObject({ shortG: 1.4, penalty: 20, scrutineerG: 2.8 });
  });

  it("says when the rules found give no figure", () => {
    const professional = rulesetById("professional-2025-26")!;
    expect(ballastFor(professional, 49)).toMatchObject({ scrutineerG: null, priced: false, penalty: 0 });
    expect(ballastFor(rulesetById("entry-2025-26")!, 40)).toBeNull();
  });
});
