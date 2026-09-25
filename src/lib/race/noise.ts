/**
 * Whether one version really is quicker than another, or the cartridges just had a better day.
 * Cartridge thrust scatters by about a fifth from one to the next, so two versions' best runs say
 * little: the question is whether the gap between their averages is bigger than the scatter of
 * the runs themselves. That is a two-sample t-test (Welch's, which does not assume both versions
 * scatter alike), done at the 95 % level teams meet in maths lessons.
 */

/** Fewer runs than this on either version and there is no telling yet. */
export const RUNS_TO_COMPARE = 3;

/** Two-sided 95 % points of Student's t by degrees of freedom; beyond the table it tends to 1.96. */
const T95: [number, number][] = [
  [1, 12.71],
  [2, 4.3],
  [3, 3.18],
  [4, 2.78],
  [5, 2.57],
  [6, 2.45],
  [7, 2.36],
  [8, 2.31],
  [9, 2.26],
  [10, 2.23],
  [12, 2.18],
  [15, 2.13],
  [20, 2.09],
  [30, 2.04],
  [60, 2.0],
];

/** The 95 % point for `df` degrees of freedom, taking the row at or below it so it never flatters. */
export function t95(df: number): number {
  if (!Number.isFinite(df) || df < 1) return T95[0]![1];
  let value = 1.96;
  for (const [rowDf, rowT] of T95) {
    if (df >= rowDf) value = rowT;
  }
  return df >= 120 ? 1.96 : value;
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function variance(values: readonly number[]): number {
  const middle = mean(values);
  return values.reduce((sum, value) => sum + (value - middle) ** 2, 0) / (values.length - 1);
}

export interface RunComparison {
  /** The newer version's average less the older one's, in seconds; negative is quicker. */
  deltaS: number;
  /** How far apart the averages must be before it is the car and not the cartridges, in seconds. */
  noiseS: number;
  /** quicker or slower beyond the noise, within it, or too few runs to say. */
  verdict: "quicker" | "slower" | "noise" | "few";
  newerRuns: number;
  olderRuns: number;
  /**
   * Runs each version would need for a gap this size to stand out, when it does not yet; null when
   * it already does, or when the gap is too small for any sensible number of runs to show.
   */
  runsNeeded: number | null;
}

/** Most runs a track day allows per version; asking for more than this says "too small to matter". */
const RUNS_CEILING = 30;

/** Compares two versions' runs, newer first. */
export function compareRuns(newer: readonly number[], older: readonly number[]): RunComparison {
  const a = newer.filter(Number.isFinite);
  const b = older.filter(Number.isFinite);
  const base = { newerRuns: a.length, olderRuns: b.length };
  if (a.length < RUNS_TO_COMPARE || b.length < RUNS_TO_COMPARE) {
    const deltaS = a.length && b.length ? mean(a) - mean(b) : Number.NaN;
    return { ...base, deltaS, noiseS: Number.NaN, verdict: "few", runsNeeded: RUNS_TO_COMPARE };
  }
  const va = variance(a) / a.length;
  const vb = variance(b) / b.length;
  const se = Math.sqrt(va + vb);
  const deltaS = mean(a) - mean(b);
  // Welch–Satterthwaite: how many degrees of freedom two unequal scatters are worth together.
  const df = se > 0 ? (va + vb) ** 2 / ((va * va) / (a.length - 1) + (vb * vb) / (b.length - 1)) : Number.POSITIVE_INFINITY;
  const noiseS = t95(df) * se;
  if (se === 0) return { ...base, deltaS, noiseS: 0, verdict: deltaS < 0 ? "quicker" : deltaS > 0 ? "slower" : "noise", runsNeeded: null };
  if (Math.abs(deltaS) > noiseS) return { ...base, deltaS, noiseS, verdict: deltaS < 0 ? "quicker" : "slower", runsNeeded: null };
  // With the scatter these runs show, each version needs about 2(t·s/Δ)² runs for Δ to stand out.
  const pooled = Math.sqrt((variance(a) + variance(b)) / 2);
  const needed = Math.abs(deltaS) > 0 ? Math.ceil(2 * ((2 * pooled) / Math.abs(deltaS)) ** 2) : Number.POSITIVE_INFINITY;
  return { ...base, deltaS, noiseS, verdict: "noise", runsNeeded: needed <= RUNS_CEILING ? Math.max(needed, Math.max(a.length, b.length) + 1) : null };
}
