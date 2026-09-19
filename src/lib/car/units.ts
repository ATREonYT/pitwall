export type Unit = "mm" | "cm" | "m" | "in";

/** Millimetres in one of each unit, so every measurement can be said in millimetres. */
export const IN_MM: Record<Unit, number> = { mm: 1, cm: 10, m: 1000, in: 25.4 };

export const UNITS: Unit[] = ["mm", "cm", "m", "in"];

/**
 * Which unit a model was drawn in. Files carry no units worth trusting — Fusion writes
 * millimetres, Blender writes metres, an STL says nothing at all — so we pick the unit that makes
 * the longest edge closest to the length a car of this class actually is, and let the team
 * override it in one click when we get it wrong.
 */
export function guessUnit(longestEdge: number, typicalMm = 210): Unit {
  if (!Number.isFinite(longestEdge) || longestEdge <= 0) return "mm";
  let best: Unit = "mm";
  let bestError = Infinity;
  for (const unit of UNITS) {
    const error = Math.abs(Math.log(Math.max(longestEdge * IN_MM[unit], 1e-6) / typicalMm));
    if (error < bestError) {
      bestError = error;
      best = unit;
    }
  }
  return best;
}

/** A length in model units, said in millimetres. */
export function toMm(value: number, unit: Unit): number {
  return value * IN_MM[unit];
}

export function formatMm(value: number): string {
  if (value >= 100) return `${value.toFixed(0)} mm`;
  if (value >= 10) return `${value.toFixed(1)} mm`;
  return `${value.toFixed(2)} mm`;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} kB`;
  return `${bytes} B`;
}

export function formatCount(value: number): string {
  return value.toLocaleString("en-GB");
}
