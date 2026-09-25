/**
 * How long a car takes over the track, from the few numbers a team measures anyway: its mass, its
 * drag at the speed they test at, and the times off the timing gate. It is a small physics model on
 * purpose. The cartridge gives a push that dies away within the first third of the track, air drag
 * grows with the square of speed, and the wheels, bearings and tether guides take a little every
 * metre. The one number nobody can measure at school, the cartridge's total push, is fitted to the
 * team's own runs, so the model is always calibrated on their car and their timing gear.
 *
 * What it is for is comparison: what a gram is worth to this car, or a tenth of its drag. Its
 * absolute times are only as good as the runs it was fitted on.
 */

/** The track, in metres. */
export const TRACK_M = 20;
/** The air speed drag figures are quoted at: where teams usually run their CFD and wind tunnel. */
export const DRAG_REF_MS = 20;
/**
 * The cartridge rides in the car: its shell all the way, its gas until it has gone. A charged
 * cartridge is about 29 g (one national regulation sets 29 ± 0.5 g), 8 g of it gas.
 */
const SHELL_KG = 0.021;
const GAS_KG = 0.008;
/** How fast the push dies away. Most of it is spent in the first six or seven metres. */
const PUSH_DECAY_S = 0.12;
const G = 9.81;
/** Rolling resistance for printed wheels on bearings, with the line running through two guides. */
export const TYPICAL_FRICTION = 0.03;
/** A cartridge's total push, when there are no runs to fit it to. */
const TYPICAL_IMPULSE_NS = 1.5;
/** Teams stay a little over the minimum mass so scales that disagree cannot cost a penalty. */
export const MASS_MARGIN_G = 0.2;

export interface CarFigures {
  massG: number;
  /** Drag at `DRAG_REF_MS`, in newtons. */
  dragN: number;
}

export interface Calibration {
  /** The cartridge's total push that makes the model match the team's runs, in newton seconds. */
  impulseNs: number;
  /** Rolling resistance as a fraction of weight. Assumed typical: it is not fitted. */
  friction: number;
  /** How many measured points it was fitted on; 0 means the typical push was used. */
  points: number;
  /** How far the fitted model sits from those points, root mean square, in seconds. */
  rmsS: number;
}

export interface Simulated {
  timeS: number;
  topSpeedMs: number;
}

/**
 * One run down the track. Steps of half a millisecond, which puts the finish within a tenth of a
 * millisecond of the exact answer; the last step is interpolated to the line.
 */
export function simulate(car: CarFigures, calibration: Pick<Calibration, "impulseNs" | "friction">, step = 0.0005): Simulated {
  const carKg = car.massG / 1000;
  const peak = calibration.impulseNs / PUSH_DECAY_S;
  let x = 0;
  let v = 0;
  let t = 0;
  let spent = 0;
  let top = 0;
  while (t < 10) {
    const push = peak * Math.exp(-t / PUSH_DECAY_S);
    const mass = carKg + SHELL_KG + GAS_KG * Math.max(0, 1 - spent / calibration.impulseNs);
    const drag = car.dragN * (v / DRAG_REF_MS) ** 2;
    const rolling = calibration.friction * mass * G;
    // Friction holds a car at rest until the push beats it; after that it only ever slows it.
    const net = v > 0 ? push - drag - rolling : Math.max(0, push - rolling);
    const next = Math.max(0, v + (net / mass) * step);
    if (next === 0 && push < rolling) break;
    const ahead = x + next * step;
    if (ahead >= TRACK_M) {
      t += (TRACK_M - x) / next;
      top = Math.max(top, next);
      return { timeS: t, topSpeedMs: top };
    }
    x = ahead;
    v = next;
    top = Math.max(top, v);
    spent += push * step;
    t += step;
  }
  return { timeS: Number.POSITIVE_INFINITY, topSpeedMs: top };
}

/**
 * The cartridge push that best explains the team's measured times, one point per car version
 * (its mass, its drag and a representative time). Friction is assumed typical rather than fitted:
 * a handful of versions cannot tell the two apart, and a push fitted on its own stays stable.
 */
export function calibrate(points: (CarFigures & { timeS: number })[], friction = TYPICAL_FRICTION): Calibration {
  const usable = points.filter((point) => point.massG > 0 && point.dragN > 0 && point.timeS > 0 && Number.isFinite(point.timeS));
  if (usable.length === 0) return { impulseNs: TYPICAL_IMPULSE_NS, friction, points: 0, rmsS: Number.NaN };
  const error = (impulseNs: number) => usable.reduce((sum, point) => sum + (simulate(point, { impulseNs, friction }).timeS - point.timeS) ** 2, 0);
  // Golden-section search: the error has one valley in push, and forty narrowings put it to a
  // millionth of a newton second.
  let lo = 0.4;
  let hi = 6;
  const ratio = (Math.sqrt(5) - 1) / 2;
  let a = hi - ratio * (hi - lo);
  let b = lo + ratio * (hi - lo);
  let fa = error(a);
  let fb = error(b);
  for (let i = 0; i < 40; i += 1) {
    if (fa < fb) {
      hi = b;
      b = a;
      fb = fa;
      a = hi - ratio * (hi - lo);
      fa = error(a);
    } else {
      lo = a;
      a = b;
      fa = fb;
      b = lo + ratio * (hi - lo);
      fb = error(b);
    }
  }
  const impulseNs = (lo + hi) / 2;
  return { impulseNs, friction, points: usable.length, rmsS: Math.sqrt(error(impulseNs) / usable.length) };
}

export type LeverKey = "mass" | "drag" | "friction";

export interface Lever {
  key: LeverKey;
  /** Race time it would take off, in seconds. Positive is faster. */
  savingS: number;
  /** The change it assumes, in the lever's own unit: grams, newtons, or a fraction of friction. */
  change: number;
  /** What each unit of the lever is worth, for the line under it: seconds per gram, per 0.01 N, per 0.01 of friction. */
  perUnitS: number;
}

/**
 * What the car's own levers are worth, largest first: down to the minimum mass (with a margin for
 * the scales), a tenth less drag, and a third less rolling friction. These are steps good teams
 * take in a season; the numbers say which to take first.
 */
export function levers(car: CarFigures, calibration: Calibration, minMassG: number | null): Lever[] {
  const base = simulate(car, calibration).timeS;
  const time = (next: CarFigures, friction = calibration.friction) => simulate(next, { impulseNs: calibration.impulseNs, friction }).timeS;
  const list: Lever[] = [];
  // Without a minimum in the team's rules there is no saying how much mass is spare, so no mass lever.
  const spare = minMassG === null ? 0 : Math.max(0, car.massG - (minMassG + MASS_MARGIN_G));
  if (spare > 0.05) list.push({ key: "mass", change: spare, savingS: base - time({ ...car, massG: car.massG - spare }), perUnitS: base - time({ ...car, massG: car.massG - 1 }) });
  list.push({ key: "drag", change: car.dragN * 0.1, savingS: base - time({ ...car, dragN: car.dragN * 0.9 }), perUnitS: base - time({ ...car, dragN: car.dragN - 0.01 }) });
  list.push({ key: "friction", change: calibration.friction / 3, savingS: base - time(car, (calibration.friction * 2) / 3), perUnitS: base - time(car, calibration.friction - 0.01) });
  return list.sort((a, b) => b.savingS - a.savingS);
}

/** The middle of a list of times, which one wild run cannot drag about the way it drags an average. */
export function median(values: number[]): number {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Sample standard deviation: how far a version's runs wander from each other. */
export function spread(values: number[]): number {
  if (values.length < 2) return Number.NaN;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1));
}
