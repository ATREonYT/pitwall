/** A time the way a timing gate shows it: seconds to three places. A missing figure is a dash. */
export const secs = (value: number) => (Number.isFinite(value) ? value.toFixed(3) : "–");

/** What a race time, a reaction, a target and a cartridge may be before the form asks again. */
export const RACE_TIME_RANGE: readonly [number, number] = [0.8, 3];
export const REACTION_RANGE: readonly [number, number] = [0.05, 1.5];
export const TARGET_RANGE: readonly [number, number] = [0.8, 2];
/** A charged cartridge weighs about 29 g; anything far outside it is a typo, or the empty shell. */
export const CARTRIDGE_RANGE: readonly [number, number] = [20, 40];

/**
 * A time typed the way it is read off the gate: "1.204", "1,204" or "1.204 s". Empty is null, for
 * a figure that was not recorded; anything else that is not a plain number is NaN.
 */
export function parseSeconds(value: string): number | null {
  const cleaned = value.trim().replace(/\s*s$/i, "").replace(",", ".");
  if (!cleaned) return null;
  return /^\d*\.?\d+$/.test(cleaned) ? Number(cleaned) : Number.NaN;
}

/** True for a parsed time inside a range. */
export function within(value: number | null, [lo, hi]: readonly [number, number]): value is number {
  return value !== null && Number.isFinite(value) && value >= lo && value <= hi;
}
