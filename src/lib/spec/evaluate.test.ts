import { describe, expect, it } from "vitest";
import { evaluate } from "@/lib/spec/evaluate";
import { exampleRuleset } from "@/lib/spec/rulesets/example";

const compliant = { mass_g: 50, width_mm: 70, height_mm: 60, wheelbase_mm: 130, wheel_mm: 30, wing_mm: 55, virtual_cargo: true, halo_unmodified: true, logo_decal: true, team_number: true };

describe("spec evaluator", () => {
  it("passes a compliant car with zero penalty", () => {
    const result = evaluate(exampleRuleset, compliant);
    expect(result.total).toBe(0);
    expect(result.failed).toBe(0);
  });

  it("charges per unit or part thereof below a minimum", () => {
    const result = evaluate(exampleRuleset, { ...compliant, mass_g: 47.2 });
    const mass = result.results.find((entry) => entry.key === "mass_g");
    expect(mass?.pass).toBe(false);
    expect(mass?.penalty).toBe(10);
    expect(result.total).toBe(10);
  });

  it("charges per unit above a maximum and adds booleans", () => {
    const result = evaluate(exampleRuleset, { ...compliant, height_mm: 66.5, team_number: false });
    expect(result.results.find((entry) => entry.key === "height_mm")?.penalty).toBe(10);
    expect(result.results.find((entry) => entry.key === "team_number")?.penalty).toBe(2);
    expect(result.total).toBe(12);
  });

  it("fails a missing measurement without inventing a penalty", () => {
    const result = evaluate(exampleRuleset, { ...compliant, wing_mm: undefined });
    const wing = result.results.find((entry) => entry.key === "wing_mm");
    expect(wing?.pass).toBe(false);
    expect(wing?.penalty).toBe(0);
  });
});
