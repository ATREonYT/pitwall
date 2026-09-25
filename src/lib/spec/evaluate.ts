import type { BooleanRule, Evaluation, NumericRule, Rule, RuleResult, Ruleset } from "@/lib/spec/types";

export type Measurements = Record<string, number | boolean | undefined>;

/**
 * How close to a limit counts as "near": sanding takes material off and paint puts mass on after
 * the check, so a part that only just passes is flagged while there is still time to leave margin.
 */
export const NEAR_MARGIN = { g: 0.5, mm: 0.3 } as const;

function step(rule: NumericRule): number {
  return rule.rounding === "ceil_0.1" ? 0.1 : 1;
}

/** How far outside its limits a value is, rounded up to the rule's step ("per unit or part thereof"). */
export function unitsOutside(rule: NumericRule, value: number): number {
  const below = rule.min !== undefined && value < rule.min ? rule.min - value : 0;
  const above = rule.max !== undefined && value > rule.max ? value - rule.max : 0;
  const deviation = Math.max(below, above);
  if (deviation <= 0) return 0;
  const size = step(rule);
  // Guarding float noise, so 0.30000000000000004 mm over is 0.3 and not 0.4.
  return Math.round(Math.ceil(deviation / size - 1e-9) * size * 10) / 10;
}

function trim(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
}

/** The limit in words: "65 to 85 mm", "48 g minimum", "65 mm maximum". Empty when there is none. */
export function rangeText(rule: NumericRule): string {
  if (rule.min !== undefined && rule.max !== undefined) return `${trim(rule.min)} to ${trim(rule.max)} ${rule.unit}`;
  if (rule.min !== undefined) return `${trim(rule.min)} ${rule.unit} minimum`;
  if (rule.max !== undefined) return `${trim(rule.max)} ${rule.unit} maximum`;
  return "";
}

export function describeRule(rule: Rule): string {
  return rule.kind === "numeric" ? rangeText(rule) : rule.label;
}

/** A numeric rule with no limit yet: listed so the team types one in from its own copy of the rules. */
export function hasLimit(rule: NumericRule): boolean {
  return rule.min !== undefined || rule.max !== undefined;
}

/** What one infringement costs a car: per unit, per wheel where the rule counts wheels, up to any cap. */
export function numericPenalty(rule: NumericRule, units: number, wheels: number): number {
  if (units <= 0 || rule.penaltyPerUnit === null) return 0;
  const raw = units * rule.penaltyPerUnit * (rule.perWheel ? wheels : 1);
  const capped = rule.cap !== undefined ? Math.min(rule.cap, raw) : raw;
  return Math.round(capped * 100) / 100;
}

function isNear(rule: NumericRule, value: number): boolean {
  const margin = NEAR_MARGIN[rule.unit];
  const fromMin = rule.min !== undefined ? value - rule.min : Number.POSITIVE_INFINITY;
  const fromMax = rule.max !== undefined ? rule.max - value : Number.POSITIVE_INFINITY;
  return Math.min(fromMin, fromMax) < margin - 1e-9;
}

/** A declaration nobody has gone through yet fails without a penalty, like a gauge nobody has used. */
function evaluateDeclaration(rule: BooleanRule, raw: Measurements[string]): RuleResult {
  const value = typeof raw === "boolean" ? raw : null;
  if (rule.optional) return { key: rule.key, measured: value, pass: true, penalty: 0, reason: rule.label, optional: true };
  if (value === true) return { key: rule.key, measured: value, pass: true, penalty: 0, reason: rule.label };
  if (value === null) return { key: rule.key, measured: null, pass: false, penalty: 0, reason: rule.label };
  if (rule.penalty === null) return { key: rule.key, measured: value, pass: false, penalty: 0, reason: rule.label, unpriced: true };
  return { key: rule.key, measured: value, pass: false, penalty: rule.penalty, reason: `${rule.label}: ${rule.penalty} pts` };
}

function evaluateRule(rule: Rule, measurements: Measurements, wheels: number): RuleResult {
  const raw = measurements[rule.key];
  if (rule.kind === "boolean") return evaluateDeclaration(rule, raw);
  const value = typeof raw === "number" && Number.isFinite(raw) ? raw : null;
  if (!hasLimit(rule)) return { key: rule.key, measured: value, pass: false, penalty: 0, reason: "", unset: true };
  if (value === null) return { key: rule.key, measured: null, pass: false, penalty: 0, reason: rangeText(rule) };
  const units = unitsOutside(rule, value);
  if (units === 0) return { key: rule.key, measured: value, pass: true, penalty: 0, reason: rangeText(rule), near: isNear(rule, value) };
  return {
    key: rule.key,
    measured: value,
    pass: false,
    penalty: numericPenalty(rule, units, wheels),
    reason: `${units.toFixed(rule.rounding === "ceil_0.1" ? 1 : 0)} ${rule.unit} outside ${rangeText(rule)}`,
    unpriced: rule.penaltyPerUnit === null,
  };
}

/** Whether a result counts towards "passed out of total": optional challenges and unset limits do not. */
export function counts(result: RuleResult): boolean {
  return !result.optional && !result.unset;
}

/**
 * Evaluates every rule for one car. The total is the sum of penalties and the score is what the
 * car keeps of the starting points. Missing measurements and declarations nobody has gone through
 * fail without a penalty, because "not checked" is a different problem from "wrong".
 */
export function evaluate(ruleset: Ruleset, measurements: Measurements): Evaluation {
  const results = ruleset.rules.map((rule) => evaluateRule(rule, measurements, ruleset.wheels));
  const total = Math.round(results.reduce((sum, result) => sum + result.penalty, 0) * 100) / 100;
  const counted = results.filter(counts);
  const passed = counted.filter((result) => result.pass).length;
  const failing = new Set(results.filter((result) => !result.pass && counts(result) && result.measured !== null).map((result) => result.key));
  const critical = ruleset.rules.filter((rule) => rule.critical && failing.has(rule.key)).map((rule) => rule.key);
  return { results, total, passed, failed: counted.length - passed, score: Math.max(0, Math.round((ruleset.startPoints - total) * 100) / 100), startPoints: ruleset.startPoints, critical };
}
