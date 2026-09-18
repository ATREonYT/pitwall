/** Spec rules (SPEC §7.3). Numeric rules measure a value against a range; boolean rules are declarations. */
export type Rounding = "ceil_1" | "ceil_0.1";

export interface NumericRule {
  kind: "numeric";
  key: string;
  label: string;
  unit: string;
  min?: number;
  max?: number;
  /** Penalty points per unit (or part thereof) outside the range. */
  penaltyPerUnit: number;
  rounding: Rounding;
  sourceClause: string;
}

export interface BooleanRule {
  kind: "boolean";
  key: string;
  label: string;
  /** Points lost when the declaration is false. */
  penalty: number;
  sourceClause: string;
}

export type Rule = NumericRule | BooleanRule;

export interface Ruleset {
  id: string;
  name: string;
  /** True until Alex verifies the values against the current regulations PDF (O3). */
  unverified: boolean;
  rules: Rule[];
}

export interface RuleResult {
  key: string;
  measured: number | boolean | null;
  pass: boolean;
  penalty: number;
  reason: string;
}

export interface Evaluation {
  results: RuleResult[];
  total: number;
  passed: number;
  failed: number;
}
