import { describe, expect, it } from "vitest";
import { toCsv, type AiLogEntry } from "@/lib/ai/log";
import { GUIDANCE, LOG_COLUMNS, PRINCIPLES } from "@/lib/ai/principles";
import { buildRulesPrompt, explain, RulesAnswer } from "@/lib/ai/rules";
import { exampleSeason } from "@/lib/season/example";
import { evaluate } from "@/lib/spec/evaluate";
import { rulesetById } from "@/lib/spec/rulesets";
import { resolveRuleset } from "@/lib/spec/team";

const exampleRuleset = rulesetById("final-2026")!;
const declared = { virtual_cargo: true, halo_unmodified: true, logo_decal: true, team_number: true, official_block: true, tether_guides: true, chamber_clear: true, four_wheels: true, ballast_container: true, ab_decals: true };
const legal = { mass_g: 50, width_mm: 70, height_mm: 60, wheelbase_mm: 128, wheel_mm: 29, wing_mm: 52, halo_notch_mm: 34, chamber_d_mm: 18.2, chamber_depth_mm: 50, chamber_height_mm: 35, ...declared };

describe("the rules check that needs no model", () => {
  it("says nothing when the car is legal", () => {
    const { findings, unmeasured } = explain(exampleRuleset, evaluate(exampleRuleset, legal));
    expect(findings).toEqual([]);
    expect(unmeasured).toEqual([]);
  });

  it("explains a light car in real units, with the clause, the points and the fix", () => {
    const { findings } = explain(exampleRuleset, evaluate(exampleRuleset, { ...legal, mass_g: 46.2 }));
    expect(findings).toHaveLength(1);
    const [finding] = findings;
    expect(finding!.clause).toBe("T2.1");
    expect(finding!.points).toBe(20);
    expect(finding!.problem).toContain("46.2 g");
    expect(finding!.problem).toContain("48 g");
    expect(finding!.fix).toMatch(/Add 1\.8 g/);
  });

  it("tells you to take material off when the car is too wide", () => {
    const { findings } = explain(exampleRuleset, evaluate(exampleRuleset, { ...legal, width_mm: 87 }));
    expect(findings[0]!.fix).toMatch(/Take 2 mm off/);
  });

  it("puts the most expensive problem first", () => {
    const { findings } = explain(exampleRuleset, evaluate(exampleRuleset, { ...legal, mass_g: 47.5, team_number: false, virtual_cargo: false }));
    expect(findings.map((finding) => finding.key)).toEqual(["virtual_cargo", "mass_g", "team_number"]);
  });

  it("separates what has not been measured from what is wrong", () => {
    const { findings, unmeasured } = explain(exampleRuleset, evaluate(exampleRuleset, { ...legal, wing_mm: undefined, ab_decals: undefined }));
    expect(findings).toEqual([]);
    expect(unmeasured.map((rule) => rule.key)).toEqual(["wing_mm", "ab_decals"]);
  });

  it("puts what the rule set does not price after what it does, and says it is not priced", () => {
    const { findings } = explain(exampleRuleset, evaluate(exampleRuleset, { ...legal, chamber_d_mm: 18.8, team_number: false }));
    expect(findings.map((finding) => [finding.key, finding.priced])).toEqual([
      ["team_number", true],
      ["chamber_d_mm", false],
    ]);
    expect(findings[1]!.problem).toContain("18.5 mm");
  });

  it("lists limits the team has not typed in yet, apart from the rest", () => {
    const professional = rulesetById("professional-2025-26")!;
    const { unset } = explain(professional, evaluate(professional, { wheelbase_mm: 130 }));
    expect(unset.map((rule) => rule.key)).toEqual(["wheelbase_mm"]);
  });

  it("never counts an optional challenge the team did not enter", () => {
    const { findings, unmeasured } = explain(exampleRuleset, evaluate(exampleRuleset, { ...legal, pit_stop: false }));
    expect([...findings, ...unmeasured].map((entry) => entry.key)).not.toContain("pit_stop");
  });
});

describe("what the model is allowed to see", () => {
  const season = exampleSeason();
  const prompt = buildRulesPrompt(exampleRuleset, { question: "Can the wing be wider than the body?", measurements: legal, versionName: "v4" });
  const everything = `${prompt.system}\n${prompt.user}`;

  it("carries the principles and the competition's guidance verbatim", () => {
    for (const line of PRINCIPLES) expect(prompt.system).toContain(line);
    expect(prompt.system).toContain(GUIDANCE);
  });

  it("never contains a word of the team's chat", () => {
    for (const message of season.messages) {
      const body = message.body.trim();
      if (body.length < 12) continue;
      expect(everything).not.toContain(body);
    }
  });

  it("never contains a check-in, which is private to the person who wrote it", () => {
    for (const checkin of season.checkins) {
      for (const text of [checkin.done, checkin.doing, checkin.stuck]) if (text.trim().length >= 12) expect(everything).not.toContain(text);
    }
  });

  it("says when the values are unverified so the answer can too", () => {
    expect(prompt.system).toContain("not yet been checked against the team's copy");
  });

  it("says so when the team has checked its copy, and carries the team's own figures", () => {
    const checked = resolveRuleset({ rulesetId: "final-2026", overrides: { "final-2026": { mass_g: { min: 49 } } }, confirmed: { rulesetId: "final-2026", byId: "u-alex", at: 1, document: "Issue 1" } }, "Professional");
    const system = buildRulesPrompt(checked, { question: "What is the minimum mass?", measurements: legal, versionName: "v4" }).system;
    expect(system).toContain("has checked these rule values");
    expect(system).toContain('"key":"mass_g","clause":"T2.1"');
    expect(system).toContain('"min":49');
  });

  it("marks a missing clause or penalty as missing, so the model cannot fill it in", () => {
    expect(prompt.system).toContain('"key":"chamber_d_mm","clause":null');
    expect(prompt.system).toContain('"penaltyPerUnit":null');
    expect(prompt.system).toContain("where a rule's clause is null");
  });

  it("caps the question so a pasted essay cannot become the prompt", () => {
    const long = buildRulesPrompt(exampleRuleset, { question: "x".repeat(2000), measurements: legal, versionName: "v4" });
    const capped = buildRulesPrompt(exampleRuleset, { question: "x".repeat(500), measurements: legal, versionName: "v4" });
    expect(long.user).toBe(capped.user);
  });

  it("insists on an answer shape the screen can render", () => {
    expect(RulesAnswer.safeParse({ answer: "No.", clauses: [{ clause: "T3.2", ruleKey: "width_mm" }], grounded: true, suggestion: null }).success).toBe(true);
    expect(RulesAnswer.safeParse({ answer: "No." }).success).toBe(false);
  });
});

describe("the AI log export", () => {
  const entry: AiLogEntry = { id: "a", when: "2026-09-20T10:00:00.000Z", tool: "SubOne race engineer (claude-opus-5)", area: "Technical regulations", prompt: "Can the wing be wider, \"really\"?", output: "secret", used: "edited", usedNote: "Checked the clause", verified: "Read T3.2 in the PDF", memberId: "u-noa" };
  const csv = toCsv([entry], (id) => (id === "u-noa" ? "Noa" : ""));
  const [header, row] = csv.split("\n");

  it("uses the competition's seven columns in its order", () => {
    expect(header).toBe(LOG_COLUMNS.join(","));
    expect(LOG_COLUMNS).toHaveLength(7);
  });

  it("writes the date, the tool, how it was used, the check and the person", () => {
    expect(row).toContain("2026-09-20");
    expect(row).toContain("claude-opus-5");
    expect(row).toContain("Edited before use. Checked the clause");
    expect(row).toContain("Read T3.2 in the PDF");
    expect(row!.endsWith(",Noa")).toBe(true);
  });

  it("escapes a quoted comma-laden prompt so the row stays one row", () => {
    expect(row).toContain('"Can the wing be wider, ""really""?"');
    expect(csv.split("\n")).toHaveLength(2);
  });

  it("never exports the model's output", () => {
    expect(csv).not.toContain("secret");
  });
});
