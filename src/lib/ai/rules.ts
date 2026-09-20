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
  return { key: rule.key, clause: rule.sourceClause, label: rule.label, points, problem, fix };
}

/**
 * Every rule the car currently fails, explained. Missing measurements are called out separately,
 * because "we have not measured it" is a different problem from "it is wrong".
 */
export function explain(ruleset: Ruleset, evaluation: Evaluation): { findings: Finding[]; unmeasured: Rule[] } {
  const findings: Finding[] = [];
  const unmeasured: Rule[] = [];
  for (const rule of ruleset.rules) {
    const result = evaluation.results.find((entry) => entry.key === rule.key);
    if (!result || result.pass) continue;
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
        points: rule.penalty,
        problem: fill(t.findings.declared, { label: rule.label }),
        fix: fill(t.findings.declare, { label: rule.label.toLowerCase() }),
      });
    }
  }
  return { findings: findings.sort((a, b) => b.points - a.points), unmeasured };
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
  const rules = ruleset.rules.map((rule) =>
    rule.kind === "numeric"
      ? { key: rule.key, clause: rule.sourceClause, label: rule.label, unit: rule.unit, min: rule.min ?? null, max: rule.max ?? null, penaltyPerUnit: rule.penaltyPerUnit, rounding: rule.rounding }
      : { key: rule.key, clause: rule.sourceClause, label: rule.label, declaration: true, penalty: rule.penalty },
  );
  const system = [
    "You are the race engineer inside a workspace used by a school racing team. The people asking are students, most of them fifteen to seventeen years old.",
    "Principles, which you follow without exception:",
    ...PRINCIPLES.map((line, index) => `${index + 1}. ${line}`),
    `The competition's own guidance on AI, which the team is held to: "${GUIDANCE}"`,
    "Answer only from the rules provided below. If the rules provided do not cover the question, say so plainly and set grounded to false; never guess a value, a clause or a penalty. Cite the clause for every fact you use. Keep the answer to three short sentences in plain English. Never write anything the team could paste into a judged portfolio.",
    ruleset.unverified ? "These rule values have not yet been verified against the current regulations document; say so if the question turns on an exact value." : "",
    `Ruleset ${ruleset.name} (${ruleset.id}) as JSON:`,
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
