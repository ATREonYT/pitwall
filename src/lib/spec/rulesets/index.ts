import { messages } from "@/lib/messages";
import type { BooleanRule, NumericRule, Rule, RuleClass, Ruleset } from "@/lib/spec/types";

/**
 * The rule sets a team can race under, one per class and season. Every value is UNVERIFIED (O3):
 * the organiser's documents could not be opened when these were gathered, so the figures come from
 * the project brief and from extracts of the regulations (docs/DECISIONS.md, 25 Sep 2026). Where no
 * figure was found for the points, the penalty is null and the check says so instead of guessing;
 * where no figure was found for a limit, the rule is listed without one for the team to type in.
 */

const L = messages.spec.rules;
const S = messages.spec.rulesets;

type RuleKey = keyof typeof L;
type NumericInput = Omit<NumericRule, "kind" | "label" | "key" | "rounding" | "sourceClause" | "penaltyPerUnit"> & { rounding?: NumericRule["rounding"]; sourceClause?: string; penaltyPerUnit?: number | null };
type BooleanInput = Omit<BooleanRule, "kind" | "label" | "key" | "sourceClause" | "penalty"> & { sourceClause?: string; penalty?: number | null };

function measured(key: RuleKey, input: NumericInput): NumericRule {
  return { kind: "numeric", key, label: L[key].label, rounding: "ceil_1", sourceClause: "", penaltyPerUnit: null, ...input };
}

function declared(key: RuleKey, input: BooleanInput): BooleanRule {
  return { kind: "boolean", key, label: L[key].label, sourceClause: "", penalty: null, ...input };
}

function set(id: keyof typeof S, ruleClass: RuleClass, season: string, extra: Pick<Ruleset, "ballastFactor" | "portfolioPages">, rules: Rule[]): Ruleset {
  return { id, ruleClass, season, name: S[id].name, basis: S[id].basis, unverified: true, startPoints: 100, wheels: 4, rules, ...extra };
}

/** The chamber the cartridge sits in, from extracts of the professional rules (clauses not found). */
const chamber = (): Rule[] => [
  measured("chamber_d_mm", { unit: "mm", min: 18.0, max: 18.5, rounding: "ceil_0.1", category: "safety" }),
  measured("chamber_depth_mm", { unit: "mm", min: 45, max: 58, category: "safety" }),
  measured("chamber_height_mm", { unit: "mm", min: 30, max: 40, category: "safety" }),
];

/** The notch that catches the arresting cable: 34.0 ± 1.0 mm above the track. */
const haloNotch = () => measured("halo_notch_mm", { unit: "mm", min: 33, max: 35, rounding: "ceil_0.1", category: "safety" });

/**
 * The top class at the 2026 international final. The first figures are the project brief's, which
 * it copied from version 1 of that final's technical regulations; the chamber, halo notch, ballast
 * and pit-stop checks come from extracts of the same year's rules.
 */
const final2026 = set("final-2026", "professional", "2026", { ballastFactor: 2, portfolioPages: { enterprise: 12, project_management: 5 } }, [
  measured("mass_g", { unit: "g", min: 48.0, penaltyPerUnit: 10, sourceClause: "T2.1", category: "performance" }),
  measured("width_mm", { unit: "mm", min: 65, max: 85, penaltyPerUnit: 5, sourceClause: "T3.2", category: "general" }),
  measured("height_mm", { unit: "mm", max: 65, penaltyPerUnit: 5, sourceClause: "T3.3", category: "general" }),
  measured("wheelbase_mm", { unit: "mm", min: 120, max: 140, penaltyPerUnit: 5, sourceClause: "T5.1", category: "general" }),
  measured("wheel_mm", { unit: "mm", min: 28, max: 32, penaltyPerUnit: 2.5, perWheel: true, sourceClause: "T5.3", category: "performance" }),
  measured("wing_mm", { unit: "mm", min: 50, penaltyPerUnit: 2, sourceClause: "T4.2", category: "general" }),
  haloNotch(),
  ...chamber(),
  declared("virtual_cargo", { penalty: 25, sourceClause: "T6.1", category: "general" }),
  declared("halo_unmodified", { penalty: 10, sourceClause: "T6.3", category: "safety" }),
  declared("logo_decal", { penalty: 5, sourceClause: "T8.1", category: "general" }),
  declared("team_number", { penalty: 2, sourceClause: "T8.2", category: "general" }),
  declared("official_block", { category: "general" }),
  declared("tether_guides", { category: "safety" }),
  declared("chamber_clear", { category: "safety" }),
  declared("four_wheels", { category: "general" }),
  declared("ballast_container", { category: "general" }),
  declared("ab_decals", { category: "general" }),
  declared("pit_stop", { category: "performance", optional: true }),
]);

/** The top class in national competitions in 2025-26, which used the 2025 final's rules. */
const professional2526 = set("professional-2025-26", "professional", "2025-26", { ballastFactor: null, portfolioPages: { enterprise: 10, project_management: 5 } }, [
  measured("mass_g", { unit: "g", min: 50.0, category: "performance" }),
  measured("width_mm", { unit: "mm", min: 65, max: 85, category: "general" }),
  measured("height_mm", { unit: "mm", max: 65, category: "general" }),
  measured("wheelbase_mm", { unit: "mm", category: "general" }),
  measured("wheel_mm", { unit: "mm", min: 28, penaltyPerUnit: 2.5, perWheel: true, category: "performance" }),
  measured("wing_mm", { unit: "mm", min: 50, category: "general" }),
  haloNotch(),
  ...chamber(),
  declared("virtual_cargo", { category: "general" }),
  declared("official_block", { category: "general" }),
  declared("halo_unmodified", { category: "safety" }),
  declared("helmet_unmodified", { category: "general" }),
  declared("tether_guides", { category: "safety" }),
  declared("chamber_clear", { category: "safety" }),
  declared("four_wheels", { category: "general" }),
  declared("ab_decals", { category: "general" }),
]);

/** The development class, 2025-26: kit parts, a machined or printed body, a 60 g minimum. */
function development(id: "development-2025-26" | "development-2026-27", season: string, minMassG: number): Ruleset {
  return set(id, "development", season, { ballastFactor: 2, portfolioPages: { enterprise: 5, project_management: 5 } }, [
    // 10 points for 0.1 to 1.0 g short, rising to 30 for 2.1 to 3.0 g: 10 a started gram, at most 30.
    measured("mass_g", { unit: "g", min: minMassG, penaltyPerUnit: 10, cap: 30, category: "performance" }),
    measured("length_mm", { unit: "mm", min: 170, max: 210, category: "general" }),
    measured("width_mm", { unit: "mm", max: 90, category: "general" }),
    measured("wheel_mm", { unit: "mm", category: "performance" }),
    measured("wing_mm", { unit: "mm", min: 50, category: "general" }),
    measured("rear_wing_mm", { unit: "mm", min: 50, category: "general" }),
    measured("front_wing_depth_mm", { unit: "mm", min: 2, max: 6, rounding: "ceil_0.1", category: "general" }),
    measured("rear_wing_depth_mm", { unit: "mm", min: 2, max: 6, rounding: "ceil_0.1", category: "general" }),
    measured("wing_clear_mm", { unit: "mm", min: 5, rounding: "ceil_0.1", category: "general" }),
    haloNotch(),
    declared("official_block", { category: "general" }),
    declared("one_piece", { category: "general" }),
    declared("halo_unmodified", { category: "safety" }),
    declared("helmet_unmodified", { category: "general" }),
    declared("tether_guides", { category: "safety" }),
    declared("ballast_container", { category: "general" }),
    declared("ab_decals", { category: "general" }),
  ]);
}

/** The entry class: kit wheels, axles and guides, checked by declaration rather than by gauge. */
const entry2526 = set("entry-2025-26", "entry", "2025-26", { ballastFactor: null, portfolioPages: {} }, [
  measured("mass_g", { unit: "g", category: "performance" }),
  declared("kit_parts", { category: "general" }),
  declared("tether_guides", { category: "safety" }),
  declared("halo_unmodified", { category: "safety" }),
  declared("helmet_unmodified", { category: "general" }),
  declared("chamber_clear", { category: "safety" }),
]);

/** Newest first within each class, so the first one for a class is its default. */
export const RULESETS: readonly Ruleset[] = [final2026, professional2526, development("development-2026-27", "2026-27", 80.0), development("development-2025-26", "2025-26", 60.0), entry2526];

export const RULE_CLASSES: readonly RuleClass[] = ["professional", "development", "entry"];

export function rulesetById(id: string | null | undefined): Ruleset | null {
  return RULESETS.find((ruleset) => ruleset.id === id) ?? null;
}

/** The class a team's settings name, in the rule sets' terms. Anything unknown reads as development. */
export function ruleClassOf(className: string): RuleClass {
  const key = className.trim().toLowerCase();
  return key === "entry" || key === "professional" ? key : "development";
}

/** The newest rule set for a class, which a team follows until it picks another. */
export function defaultRuleset(className: string): Ruleset {
  const ruleClass = ruleClassOf(className);
  return RULESETS.find((ruleset) => ruleset.ruleClass === ruleClass)!;
}

/** A rule's name from its key, for records saved under any rule set; the key itself when it is unknown. */
export function ruleLabel(key: string): string {
  return (L as Record<string, { label: string } | undefined>)[key]?.label ?? key;
}
