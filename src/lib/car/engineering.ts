import { DRAG_REF_MS, MASS_MARGIN_G, median, spread } from "@/lib/race/model";
import type { AeroResult, BuildPart, FrictionTest, Id, Measurement } from "@/lib/season/types";
import { numericPenalty, unitsOutside } from "@/lib/spec/evaluate";
import type { NumericRule, Ruleset } from "@/lib/spec/types";

/**
 * The numbers an engineering team keeps about its car, worked out from what it logged: how heavy
 * the car is coming out part by part, what each version's drag really is, how freely it rolls,
 * and what the made car measures against its CAD and the rules. Pure functions, so every screen
 * and every test gets the same answer.
 */

function massRule(ruleset: Ruleset): NumericRule | null {
  const rule = ruleset.rules.find((entry) => entry.kind === "numeric" && entry.key === "mass_g");
  return rule && rule.kind === "numeric" ? rule : null;
}

/**
 * The rules' minimum mass, in grams, from the team's rule set. One place, so no screen disagrees.
 * Null when the rule set has no minimum yet (the entry class, until the team types one in).
 */
export function minMassG(ruleset: Ruleset): number | null {
  const min = massRule(ruleset)?.min;
  return typeof min === "number" ? min : null;
}

export interface Ballast {
  /** How far under the minimum the car is now; zero when it is only inside the margin. */
  shortG: number;
  /** What to add to reach the minimum and the margin kept for scales that disagree, to 0.1 g. */
  addG: number;
  /** The car's mass once it is added. */
  toG: number;
  /** What the scrutineers would add if it arrived as it is, where the rules say; null where they do not. */
  scrutineerG: number | null;
  /** What arriving as it is would cost in points, and whether the rules found give a figure. */
  penalty: number;
  priced: boolean;
}

/**
 * Ballast for a car under (or just over) the minimum mass. Ballast goes in the container under
 * the halo, and a car that arrives short has more added for it than it was short by, as well as
 * any points, so topping it up beforehand is always the cheaper way.
 */
export function ballastFor(ruleset: Ruleset, massG: number | null | undefined): Ballast | null {
  const rule = massRule(ruleset);
  if (!rule || typeof rule.min !== "number" || typeof massG !== "number" || !Number.isFinite(massG) || massG <= 0) return null;
  const target = rule.min + MASS_MARGIN_G;
  if (massG >= target - 1e-9) return null;
  const addG = Math.ceil((target - massG) * 10 - 1e-9) / 10;
  const shortG = Math.max(0, Math.round((rule.min - massG) * 100) / 100);
  return {
    shortG,
    addG,
    toG: Math.round((massG + addG) * 10) / 10,
    scrutineerG: ruleset.ballastFactor !== null && shortG > 0 ? Math.round(shortG * ruleset.ballastFactor * 10) / 10 : shortG > 0 ? null : 0,
    penalty: numericPenalty(rule, unitsOutside(rule, massG), ruleset.wheels),
    priced: rule.penaltyPerUnit !== null,
  };
}

export interface MassBudget {
  /** Every weighed part added up, copies included. */
  weighedG: number;
  /** Parts weighed, and parts on the list. */
  weighed: number;
  total: number;
  /** The parts nobody has weighed yet: the car is at least this heavy, not exactly. */
  missing: BuildPart[];
  /** Over the minimum plus the margin kept for scales that disagree; negative is under. */
  headroomG: number;
  /** What the weighed parts come to is already under the minimum, with everything else to come. */
  complete: boolean;
}

/**
 * The car's mass as it comes together. Until every part is weighed the total is a floor, not the
 * answer, and the screen says so; once it is complete, the headroom is what there is to lose (or
 * the ballast to add) before scrutineering.
 */
export function massBudget(parts: readonly BuildPart[], min: number): MassBudget {
  const weighedParts = parts.filter((part) => part.massG !== null && part.massG > 0);
  const weighedG = Math.round(weighedParts.reduce((sum, part) => sum + (part.massG ?? 0), 0) * 100) / 100;
  const missing = parts.filter((part) => part.massG === null || part.massG <= 0);
  return {
    weighedG,
    weighed: weighedParts.length,
    total: parts.length,
    missing,
    headroomG: Math.round((weighedG - (min + MASS_MARGIN_G)) * 100) / 100,
    complete: missing.length === 0 && parts.length > 0,
  };
}

/** A drag figure moved to the reference speed: drag grows with the square of speed. */
export function dragAtReference(result: Pick<AeroResult, "dragN" | "speedMs">): number {
  return result.speedMs > 0 ? result.dragN * (DRAG_REF_MS / result.speedMs) ** 2 : result.dragN;
}

export interface VersionAero {
  versionId: Id;
  /** The middle figure at the reference speed, which is what the version's drag should be. */
  dragN: number;
  spreadN: number;
  count: number;
  methods: AeroResult["method"][];
}

/** Each version's drag from its logged results, newest result first in, one entry per version. */
export function aeroByVersion(results: readonly AeroResult[]): Map<Id, VersionAero> {
  const byVersion = new Map<Id, AeroResult[]>();
  for (const result of results) byVersion.set(result.versionId, [...(byVersion.get(result.versionId) ?? []), result]);
  const out = new Map<Id, VersionAero>();
  for (const [versionId, list] of byVersion) {
    const figures = list.map(dragAtReference);
    out.set(versionId, { versionId, dragN: Math.round(median(figures) * 10_000) / 10_000, spreadN: spread(figures), count: list.length, methods: [...new Set(list.map((entry) => entry.method))] });
  }
  return out;
}

/** Figures further apart than this share of their middle point at the set-up rather than the car. */
export const AERO_SPREAD_SHARE = 0.05;

/** Rolling friction from one roll-down: the height the car was released from over the distance it went. */
export function frictionFromRolldown(test: Pick<FrictionTest, "heightMm" | "distanceMm">): number | null {
  if (!test.heightMm || !test.distanceMm || test.heightMm <= 0 || test.distanceMm <= test.heightMm) return null;
  return test.heightMm / test.distanceMm;
}

/**
 * The car's rolling friction from its roll-downs: the middle one, so one bad release cannot drag it
 * about. Only a version's own tests count, since a new axle or wheel changes it; null with none.
 */
export function measuredFriction(tests: readonly FrictionTest[], versionId: Id | null): { value: number; count: number } | null {
  const values = tests
    .filter((test) => test.kind === "rolldown" && (versionId === null || test.versionId === versionId))
    .map(frictionFromRolldown)
    .filter((value): value is number => value !== null && Number.isFinite(value));
  if (values.length === 0) return null;
  return { value: Math.round(median(values) * 10_000) / 10_000, count: values.length };
}

/** A wheel that spins for less than this share of the freest wheel's time is dragging. */
export const SPIN_SHARE = 0.75;

/** The wheels whose last spin test was well short of the freest one: the ones to look at first. */
export function draggingWheels(tests: readonly FrictionTest[], versionId: Id | null): { wheel: string; seconds: number; best: number }[] {
  const latest = new Map<string, number>();
  for (const test of tests) {
    if (test.kind !== "spin" || test.seconds === null || (versionId !== null && test.versionId !== versionId)) continue;
    const key = test.wheel.trim().toLowerCase();
    if (!latest.has(key)) latest.set(key, test.seconds);
  }
  if (latest.size < 2) return [];
  const best = Math.max(...latest.values());
  const names = new Map(tests.filter((test) => test.kind === "spin").map((test) => [test.wheel.trim().toLowerCase(), test.wheel.trim()]));
  return [...latest.entries()].filter(([, seconds]) => seconds < best * SPIN_SHARE).map(([key, seconds]) => ({ wheel: names.get(key) ?? key, seconds, best }));
}

/** The newest measurement of each thing on one car (or on any car, when `carId` is null). */
export function latestMeasurements(measurements: readonly Measurement[], carId: Id | null): Map<string, Measurement> {
  const out = new Map<string, Measurement>();
  const sorted = [...measurements].sort((a, b) => b.at - a.at);
  for (const entry of sorted) {
    if (carId !== null && entry.carId !== carId) continue;
    if (!out.has(entry.key)) out.set(entry.key, entry);
  }
  return out;
}

/** How far a made dimension is off its CAD figure, in its own unit; null without a figure to compare. */
export function offNominal(entry: Pick<Measurement, "nominal" | "measured">): number | null {
  return entry.nominal === null ? null : Math.round((entry.measured - entry.nominal) * 100) / 100;
}
