import { describe, expect, it } from "vitest";
import { toCsv, type AiLogEntry } from "@/lib/ai/log";
import { GUIDANCE, LOG_COLUMNS, PRINCIPLES } from "@/lib/ai/principles";
import { buildRulesPrompt, explain, RulesAnswer } from "@/lib/ai/rules";
import { exampleSeason } from "@/lib/season/example";
import { evaluate } from "@/lib/spec/evaluate";
import { exampleRuleset } from "@/lib/spec/rulesets/example";

const legal = { mass_g: 50, width_mm: 70, height_mm: 60, wheelbase_mm: 128, wheel_mm: 29, wing_mm: 52, virtual_cargo: true, halo_unmodified: true, logo_decal: true, team_number: true };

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
    const { findings, unmeasured } = explain(exampleRuleset, evaluate(exampleRuleset, { ...legal, wing_mm: undefined }));
    expect(findings).toEqual([]);
    expect(unmeasured.map((rule) => rule.key)).toEqual(["wing_mm"]);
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
    expect(prompt.system).toContain("not yet been verified");
  });

  it("caps the question so a pasted essay cannot become the prompt", () => {
    const long = buildRulesPrompt(exampleRuleset, { question: "x".repeat(2000), measurements: legal, versionName: "v4" });
    expect(long.user.length).toBeLessThan(2000);
  });

  it("insists on an answer shape the screen can render", () => {
    expect(RulesAnswer.safeParse({ answer: "No.", clauses: [{ clause: "T3.2", ruleKey: "width_mm" }], grounded: true, suggestion: null }).success).toBe(true);
    expect(RulesAnswer.safeParse({ answer: "No." }).success).toBe(false);
  });
});

describe("the AI log export", () => {
  const entry: AiLogEntry = { id: "a", when: "2026-09-20T10:00:00.000Z", tool: "Pit Wall race engineer (claude-opus-5)", area: "Technical regulations", prompt: "Can the wing be wider, \"really\"?", output: "secret", used: "edited", usedNote: "Checked the clause", verified: "Read T3.2 in the PDF", memberId: "u-noa" };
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
