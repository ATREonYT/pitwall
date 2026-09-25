import { describe, expect, it } from "vitest";
import { evaluate, numericPenalty } from "@/lib/spec/evaluate";
import { rulesetById } from "@/lib/spec/rulesets";
import type { NumericRule } from "@/lib/spec/types";

const final = rulesetById("final-2026")!;
const development = rulesetById("development-2025-26")!;

const declarations = { virtual_cargo: true, halo_unmodified: true, logo_decal: true, team_number: true, official_block: true, tether_guides: true, chamber_clear: true, four_wheels: true, ballast_container: true, ab_decals: true };
const compliant = { mass_g: 50, width_mm: 70, height_mm: 60, wheelbase_mm: 130, wheel_mm: 30, wing_mm: 55, halo_notch_mm: 34, chamber_d_mm: 18.2, chamber_depth_mm: 50, chamber_height_mm: 35, ...declarations };

describe("spec evaluator", () => {
  it("passes a compliant car with zero penalty and the full score", () => {
    const result = evaluate(final, compliant);
    expect(result.total).toBe(0);
    expect(result.failed).toBe(0);
    expect(result.score).toBe(100);
  });

  it("charges per unit or part thereof below a minimum", () => {
    const result = evaluate(final, { ...compliant, mass_g: 47.2 });
    const mass = result.results.find((entry) => entry.key === "mass_g");
    expect(mass?.pass).toBe(false);
    expect(mass?.penalty).toBe(10);
    expect(result.score).toBe(90);
  });

  it("charges per unit above a maximum and adds declarations the car fails", () => {
    const result = evaluate(final, { ...compliant, height_mm: 66.5, team_number: false });
    expect(result.results.find((entry) => entry.key === "height_mm")?.penalty).toBe(10);
    expect(result.results.find((entry) => entry.key === "team_number")?.penalty).toBe(2);
    expect(result.total).toBe(12);
  });

  it("charges a wheel rule once for every wheel", () => {
    const result = evaluate(final, { ...compliant, wheel_mm: 27.9 });
    // 0.1 mm under rounds up to 1 mm, at 2.5 points a millimetre, on each of four wheels.
    expect(result.results.find((entry) => entry.key === "wheel_mm")?.penalty).toBe(10);
  });

  it("caps a banded penalty", () => {
    const light = (grams: number) => evaluate(development, { mass_g: grams }).results.find((entry) => entry.key === "mass_g")!.penalty;
    expect(light(59.5)).toBe(10);
    expect(light(58.5)).toBe(20);
    expect(light(57.2)).toBe(30);
    expect(light(50)).toBe(30);
  });

  it("fails a missing measurement without inventing a penalty", () => {
    const result = evaluate(final, { ...compliant, wing_mm: undefined });
    const wing = result.results.find((entry) => entry.key === "wing_mm");
    expect(wing?.pass).toBe(false);
    expect(wing?.penalty).toBe(0);
  });

  it("fails a declaration nobody has gone through without a penalty, and one the car fails with it", () => {
    const unchecked = evaluate(final, { ...compliant, virtual_cargo: undefined }).results.find((entry) => entry.key === "virtual_cargo")!;
    expect(unchecked.pass).toBe(false);
    expect(unchecked.penalty).toBe(0);
    expect(unchecked.measured).toBeNull();
    expect(evaluate(final, { ...compliant, virtual_cargo: false }).results.find((entry) => entry.key === "virtual_cargo")!.penalty).toBe(25);
  });

  it("says when a failing rule has no figure for the points rather than making one up", () => {
    const result = evaluate(final, { ...compliant, chamber_d_mm: 18.8 });
    const chamber = result.results.find((entry) => entry.key === "chamber_d_mm")!;
    expect(chamber.pass).toBe(false);
    expect(chamber.unpriced).toBe(true);
    expect(chamber.penalty).toBe(0);
    expect(chamber.reason).toContain("0.3 mm");
  });

  it("flags a pass that sits within the margin of a limit", () => {
    const result = evaluate(final, { ...compliant, width_mm: 65.1, mass_g: 48.3 });
    expect(result.results.find((entry) => entry.key === "width_mm")?.near).toBe(true);
    expect(result.results.find((entry) => entry.key === "mass_g")?.near).toBe(true);
    expect(result.results.find((entry) => entry.key === "height_mm")?.near).toBe(false);
  });

  it("leaves optional challenges and rules with no limit out of the count", () => {
    const professional = rulesetById("professional-2025-26")!;
    const result = evaluate(professional, { wheelbase_mm: 130 });
    const wheelbase = result.results.find((entry) => entry.key === "wheelbase_mm")!;
    expect(wheelbase.unset).toBe(true);
    expect(result.passed + result.failed).toBe(professional.rules.length - 1);
    const challenge = evaluate(final, compliant).results.find((entry) => entry.key === "pit_stop")!;
    expect(challenge.optional).toBe(true);
    expect(challenge.pass).toBe(true);
  });

  it("lists a failing critical rule", () => {
    const critical = { ...final, rules: final.rules.map((rule) => (rule.key === "tether_guides" ? { ...rule, critical: true } : rule)) };
    expect(evaluate(critical, { ...compliant, tether_guides: false }).critical).toEqual(["tether_guides"]);
    expect(evaluate(critical, { ...compliant, tether_guides: undefined }).critical).toEqual([]);
  });

  it("prices per unit, per wheel and up to a cap", () => {
    const rule: NumericRule = { kind: "numeric", key: "x", label: "X", unit: "mm", min: 10, penaltyPerUnit: 2, rounding: "ceil_1", sourceClause: "", category: "general" };
    expect(numericPenalty(rule, 3, 4)).toBe(6);
    expect(numericPenalty({ ...rule, perWheel: true }, 3, 4)).toBe(24);
    expect(numericPenalty({ ...rule, perWheel: true, cap: 20 }, 3, 4)).toBe(20);
    expect(numericPenalty({ ...rule, penaltyPerUnit: null }, 3, 4)).toBe(0);
  });
});
