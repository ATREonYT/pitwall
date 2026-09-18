import type { Evaluation, NumericRule, Rule, RuleResult, Ruleset } from "@/lib/spec/types";

export type Measurements = Record<string, number | boolean | undefined>;

function unitsOutside(rule: NumericRule, value: number): number {
  const below = rule.min !== undefined && value < rule.min ? rule.min - value : 0;
  const above = rule.max !== undefined && value > rule.max ? value - rule.max : 0;
  const deviation = Math.max(below, above);
  if (deviation <= 0) return 0;
  const step = rule.rounding === "ceil_0.1" ? 0.1 : 1;
  // "per unit or part thereof": round the deviation up to the next step, guarding float noise
  return Math.ceil(deviation / step - 1e-9) * step;
}

function rangeText(rule: NumericRule): string {
  if (rule.min !== undefined && rule.max !== undefined) return `${rule.min} to ${rule.max} ${rule.unit}`;
  if (rule.min !== undefined) return `${rule.min} ${rule.unit} minimum`;
  if (rule.max !== undefined) return `${rule.max} ${rule.unit} maximum`;
  return rule.unit;
}

export function describeRule(rule: Rule): string {
  return rule.kind === "numeric" ? rangeText(rule) : rule.label;
}

function evaluateRule(rule: Rule, measurements: Measurements): RuleResult {
  const raw = measurements[rule.key];
  if (rule.kind === "boolean") {
    const value = typeof raw === "boolean" ? raw : null;
    const pass = value === true;
    return { key: rule.key, measured: value, pass, penalty: pass ? 0 : rule.penalty, reason: pass ? rule.label : `${rule.label}: ${rule.penalty} pts` };
  }
  const value = typeof raw === "number" && Number.isFinite(raw) ? raw : null;
  if (value === null) return { key: rule.key, measured: null, pass: false, penalty: 0, reason: rangeText(rule) };
  const units = unitsOutside(rule, value);
  const penalty = Math.round(units * rule.penaltyPerUnit * 100) / 100;
  const pass = units === 0;
  return {
    key: rule.key,
    measured: value,
    pass,
    penalty,
    reason: pass ? rangeText(rule) : `${units.toFixed(rule.rounding === "ceil_0.1" ? 1 : 0)} ${rule.unit} outside ${rangeText(rule)}`,
  };
}

/** Evaluates every rule; the total is the sum of penalties. Missing measurements fail without penalty. */
export function evaluate(ruleset: Ruleset, measurements: Measurements): Evaluation {
  const results = ruleset.rules.map((rule) => evaluateRule(rule, measurements));
  const total = Math.round(results.reduce((sum, result) => sum + result.penalty, 0) * 100) / 100;
  const passed = results.filter((result) => result.pass).length;
  return { results, total, passed, failed: results.length - passed };
}
