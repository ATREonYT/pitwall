/**
 * The rules engineer's two halves. The first needs no model at all: it takes what the evaluator
 * already knows and says it in words a fifteen-year-old can act on, with the clause and the points.
 * The second builds what a model is allowed to see, from structured data only, and the shape it
 * must answer in.
 */
import { z } from "zod";
import { GUIDANCE, PRINCIPLES } from "@/lib/ai/principles";
import { messages as copy, fill } from "@/lib/messages";
import { evaluate, type Measurements } from "@/lib/spec/evaluate";
import type { Evaluation, NumericRule, Rule, Ruleset } from "@/lib/spec/types";

const t = copy.screens.car.engineer;

export interface Finding {
  key: string;
  clause: string;
  label: string;
  points: number;
  /** False when the rule set gives no figure for the points, so `points` is 0 and not "free". */
  priced: boolean;
  /** One sentence saying what is wrong, in real units. */
  problem: string;
  /** One sentence saying what to do about it. */
  fix: string;
}

function trim(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function numericFinding(rule: NumericRule, measured: number, points: number): Finding {
  const below = rule.min !== undefined && measured < rule.min;
  const limit = below ? rule.min! : rule.max!;
  const gap = Math.abs(measured - limit);
  const problem = fill(below ? t.findings.under : t.findings.over, { label: rule.label, measured: trim(measured), limit: trim(limit), unit: rule.unit });
  const fix = fill(below ? t.findings.add : t.findings.remove, { gap: trim(Math.ceil(gap * 10) / 10), unit: rule.unit, label: rule.label.toLowerCase() });
  return { key: rule.key, clause: rule.sourceClause, label: rule.label, points, priced: rule.penaltyPerUnit !== null, problem, fix };
}

/**
 * Every rule the car currently fails, explained, the costliest first and the ones the rule set does
 * not price after them. Missing measurements are called out separately, because "we have not
 * measured it" is a different problem from "it is wrong", and so are limits the team has not typed
 * in yet. Optional challenges never fail.
 */
export function explain(ruleset: Ruleset, evaluation: Evaluation): { findings: Finding[]; unmeasured: Rule[]; unset: Rule[] } {
  const findings: Finding[] = [];
  const unmeasured: Rule[] = [];
  const unset: Rule[] = [];
  for (const rule of ruleset.rules) {
    const result = evaluation.results.find((entry) => entry.key === rule.key);
    if (!result || result.pass || result.optional) continue;
    if (result.unset) {
      unset.push(rule);
      continue;
    }
    // Not measured, or a declaration nobody has gone through yet.
    if (result.measured === null) {
      unmeasured.push(rule);
      continue;
    }
    if (rule.kind === "numeric" && typeof result.measured === "number") {
      findings.push(numericFinding(rule, result.measured, result.penalty));
    } else if (rule.kind === "boolean") {
      findings.push({
        key: rule.key,
        clause: rule.sourceClause,
        label: rule.label,
        points: rule.penalty ?? 0,
        priced: rule.penalty !== null,
        problem: fill(t.findings.declared, { label: rule.label }),
        fix: fill(t.findings.declare, { label: rule.label.toLowerCase() }),
      });
    }
  }
  const sorted = findings.sort((a, b) => Number(b.priced) - Number(a.priced) || b.points - a.points);
  return { findings: sorted, unmeasured, unset };
}

/** What comes back from the model. Structured, so the screen renders data and not prose. */
export const RulesAnswer = z.object({
  /** Plain English, at a fifteen-year-old's reading level, three sentences at most. */
  answer: z.string(),
  /** Every clause the answer rests on. Empty when the answer is that the rules provided do not say. */
  clauses: z.array(z.object({ clause: z.string(), ruleKey: z.string().nullable() })),
  /** False when the question cannot be answered from the rules provided, in which case the answer says so. */
  grounded: z.boolean(),
  /** One concrete next step for the team, or null when nothing needs doing. */
  suggestion: z.string().nullable(),
});
export type RulesAnswer = z.infer<typeof RulesAnswer>;

export interface RulesRequest {
  question: string;
  measurements: Measurements;
  versionName: string;
}

/**
 * What the model sees: the principles, the ruleset as data, the car's current numbers and the
 * evaluator's verdict, then the question. Nothing else exists as far as it is concerned. Kept as
 * a pure function so a test can prove that no chat text can ever reach it.
 */
export function buildRulesPrompt(ruleset: Ruleset, request: RulesRequest): { system: string; user: string } {
  const evaluation = evaluate(ruleset, request.measurements);
  // Null means the rule set has no figure: the model must say so rather than fill it in.
  const rules = ruleset.rules.map((rule) =>
    rule.kind === "numeric"
      ? { key: rule.key, clause: rule.sourceClause || null, label: rule.label, category: rule.category, unit: rule.unit, min: rule.min ?? null, max: rule.max ?? null, penaltyPerUnit: rule.penaltyPerUnit, perWheel: rule.perWheel ?? false, cap: rule.cap ?? null, rounding: rule.rounding, critical: rule.critical ?? false }
      : { key: rule.key, clause: rule.sourceClause || null, label: rule.label, category: rule.category, declaration: true, penalty: rule.penalty, optional: rule.optional ?? false, critical: rule.critical ?? false },
  );
  const system = [
    "You are the race engineer inside a workspace used by a school racing team. The people asking are students, most of them fifteen to seventeen years old.",
    "Principles, which you follow without exception:",
    ...PRINCIPLES.map((line, index) => `${index + 1}. ${line}`),
    `The competition's own guidance on AI, which the team is held to: "${GUIDANCE}"`,
    "Answer only from the rules provided below. If the rules provided do not cover the question, say so plainly and set grounded to false; never guess a value, a clause or a penalty. Cite the clause for every fact you use; where a rule's clause is null, name the rule instead and say its clause is not recorded. Where a limit or a penalty is null, say the rule set does not give it and the team should read its own copy of the rules. Keep the answer to three short sentences in plain English. Never write anything the team could paste into a judged portfolio.",
    ruleset.unverified
      ? "These rule values have not yet been checked against the team's copy of the regulations; say so if the question turns on an exact value."
      : "The team has checked these rule values against its own copy of the regulations.",
    `Rule set ${ruleset.name} (${ruleset.id}), season ${ruleset.season}. Where the values come from: ${ruleset.basis}`,
    `Every car starts scrutineering on ${ruleset.startPoints} points and penalties come off them.${ruleset.ballastFactor !== null ? ` A car that is short of the minimum mass has ${ruleset.ballastFactor} g of ballast added for every gram it is short.` : ""}`,
    "Rules as JSON:",
    JSON.stringify(rules),
  ]
    .filter(Boolean)
    .join("\n");
  const user = [
    `Car version: ${request.versionName}`,
    `Measurements as JSON: ${JSON.stringify(request.measurements)}`,
    `Evaluator verdict as JSON: ${JSON.stringify({ total: evaluation.total, passed: evaluation.passed, failed: evaluation.failed, results: evaluation.results })}`,
    `Question: ${request.question.trim().slice(0, 500)}`,
  ].join("\n");
  return { system, user };
}
