/**
 * Spec rules (SPEC §7.3). A rule set is one class's rules for one season: numeric rules measure a
 * value against a range, declarations are things the team confirms about the car. Every limit and
 * penalty is data, so a team can type in the figures from its own copy of the rules and the check,
 * the race model and the race engineer all follow.
 */
export type Rounding = "ceil_1" | "ceil_0.1";

/** How the rules group themselves: the car's look, what keeps people safe, and what makes it fast. */
export type RuleCategory = "general" | "safety" | "performance";

/** The class a rule set is for, as a team's settings name classes. */
export type RuleClass = "entry" | "development" | "professional";

export interface NumericRule {
  kind: "numeric";
  key: string;
  /** From `messages.spec.rules`, filled in when the rule set is built. */
  label: string;
  unit: "g" | "mm";
  min?: number;
  max?: number;
  /**
   * Points per unit (or part thereof) outside the range. Null when no figure was found: the car
   * still fails, and the check says the points are not known rather than inventing them.
   */
  penaltyPerUnit: number | null;
  rounding: Rounding;
  /** Charged once for every wheel outside the limit, as the rules count wheels. */
  perWheel?: boolean;
  /** The most one infringement can cost a car, where the rules band it. */
  cap?: number;
  /** The clause in the rules, or empty when no source gave one. */
  sourceClause: string;
  category: RuleCategory;
  /** Breaking it stops the car racing until it is fixed, whatever it costs in points. */
  critical?: boolean;
}

export interface BooleanRule {
  kind: "boolean";
  key: string;
  label: string;
  /** Points lost when the declaration is false; null when no figure was found. */
  penalty: number | null;
  sourceClause: string;
  category: RuleCategory;
  critical?: boolean;
  /** A challenge the team may enter, not a requirement: it never costs points. */
  optional?: boolean;
}

export type Rule = NumericRule | BooleanRule;

export interface Ruleset {
  id: string;
  ruleClass: RuleClass;
  /** The season it is for, like "2025-26". */
  season: string;
  /** From `messages.spec.rulesets`, filled in when the rule set is built. */
  name: string;
  /** Where its values come from, in a sentence, so a team knows what to check them against. */
  basis: string;
  /** True until someone checks the values against the current regulations (O3). */
  unverified: boolean;
  /** Points every car starts scrutineering with; penalties come off them. */
  startPoints: number;
  /**
   * Grams of ballast the scrutineers add for every gram a car is short, where the rules say so
   * (0.2 g for every 0.1 g is 2). Null when the rules found say nothing about it.
   */
  ballastFactor: number | null;
  /** How many wheels a per-wheel penalty counts. */
  wheels: number;
  /**
   * The most pages each judged portfolio may have, where the rules found say, covers included.
   * Judges stop reading at the limit, so a page past it scores nothing.
   */
  portfolioPages: Partial<Record<"design_engineering" | "project_management" | "enterprise", number>>;
  rules: Rule[];
}

export interface RuleResult {
  key: string;
  measured: number | boolean | null;
  pass: boolean;
  penalty: number;
  reason: string;
  /** Passes, but close enough to a limit that sanding or paint could tip it over. */
  near?: boolean;
  /** Fails, and no figure for the points was found. */
  unpriced?: boolean;
  /** The rule has no limit to check against until the team types one in. */
  unset?: boolean;
  /** A declaration the team may skip without losing anything. */
  optional?: boolean;
}

export interface Evaluation {
  results: RuleResult[];
  total: number;
  passed: number;
  failed: number;
  /** What a car would score out of the rule set's starting points. */
  score: number;
  startPoints: number;
  /** Failing rules that stop the car racing until they are fixed. */
  critical: string[];
}
