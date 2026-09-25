import type { RuleOverride, Season, TeamRules } from "@/lib/season/types";
import { defaultRuleset, rulesetById } from "@/lib/spec/rulesets";
import type { Rule, Ruleset } from "@/lib/spec/types";

/**
 * The rules a team actually races under: the rule set it chose (or its class's newest), with the
 * figures it typed in from its own copy laid over the top. Every screen, the race model and the
 * race engineer read the car against this one object, so none of them can disagree.
 */

export const NO_TEAM_RULES: TeamRules = { rulesetId: null, overrides: {}, confirmed: null };

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/** Makes stored rules safe to use, whatever an older copy of the workspace saved. */
export function normalizeTeamRules(value: unknown): TeamRules {
  const raw = isObject(value) ? value : {};
  const overrides: TeamRules["overrides"] = {};
  if (isObject(raw.overrides)) {
    for (const [id, keys] of Object.entries(raw.overrides)) if (isObject(keys)) overrides[id] = keys as Record<string, RuleOverride>;
  }
  const confirmed = isObject(raw.confirmed) && typeof raw.confirmed.document === "string" && typeof raw.confirmed.rulesetId === "string" ? (raw.confirmed as TeamRules["confirmed"]) : null;
  return {
    rulesetId: typeof raw.rulesetId === "string" && rulesetById(raw.rulesetId) ? raw.rulesetId : null,
    overrides,
    confirmed,
  };
}

/** The rule set a team's choice points at, before its own figures. */
export function chosenRuleset(rules: TeamRules, className: string): Ruleset {
  return rulesetById(rules.rulesetId) ?? defaultRuleset(className);
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function applyOverride(rule: Rule, override: RuleOverride | undefined): Rule {
  if (!override) return rule;
  const clause = typeof override.clause === "string" ? override.clause.trim() : rule.sourceClause;
  const critical = typeof override.critical === "boolean" ? override.critical : rule.critical;
  if (rule.kind === "boolean") {
    const penalty = override.penalty === null ? null : finite(override.penalty) ? override.penalty : rule.penalty;
    return { ...rule, penalty, sourceClause: clause, critical };
  }
  const next = { ...rule, sourceClause: clause, critical };
  if (override.min === null) delete next.min;
  else if (finite(override.min)) next.min = override.min;
  if (override.max === null) delete next.max;
  else if (finite(override.max)) next.max = override.max;
  if (override.penalty === null) next.penaltyPerUnit = null;
  else if (finite(override.penalty)) next.penaltyPerUnit = override.penalty;
  return next;
}

/** The team's own figures for one rule set. */
export function overridesFor(rules: TeamRules, rulesetId: string): Record<string, RuleOverride> {
  return rules.overrides[rulesetId] ?? {};
}

/** Whether the team has checked this set's values against its own copy since last changing one. */
export function confirmationFor(rules: TeamRules, rulesetId: string): TeamRules["confirmed"] {
  return rules.confirmed && rules.confirmed.rulesetId === rulesetId ? rules.confirmed : null;
}

/** A rule set with a team's figures over it. Confirmed figures are no longer unverified. */
export function withOverrides(base: Ruleset, rules: TeamRules): Ruleset {
  const own = overridesFor(rules, base.id);
  const confirmed = confirmationFor(rules, base.id);
  if (Object.keys(own).length === 0 && !confirmed) return base;
  return { ...base, unverified: confirmed ? false : base.unverified, rules: base.rules.map((rule) => applyOverride(rule, own[rule.key])) };
}

/** Keys whose figures the team changed from the rule set's. */
export function overriddenKeys(rules: TeamRules, base: Ruleset): Set<string> {
  const own = overridesFor(rules, base.id);
  return new Set(base.rules.filter((rule) => own[rule.key] && Object.keys(own[rule.key]!).length > 0).map((rule) => rule.key));
}

/** The rules for a team's stored choice and class, for the server, which has no season to hand. */
export function resolveRuleset(rules: TeamRules, className: string): Ruleset {
  return withOverrides(chosenRuleset(rules, className), rules);
}

const cache = new WeakMap<TeamRules, Map<string, Ruleset>>();

/**
 * The team's rules, the same object for as long as neither the rules nor the class change, so a
 * screen can memoise on it.
 */
export function teamRuleset(season: Pick<Season, "rules" | "team">): Ruleset {
  const rules = season.rules ?? NO_TEAM_RULES;
  const className = season.team.className;
  let byClass = cache.get(rules);
  if (!byClass) {
    byClass = new Map();
    cache.set(rules, byClass);
  }
  const hit = byClass.get(className);
  if (hit) return hit;
  const ruleset = resolveRuleset(rules, className);
  byClass.set(className, ruleset);
  return ruleset;
}
