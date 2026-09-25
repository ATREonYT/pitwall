import { simulate, type Calibration, type CarFigures } from "@/lib/race/model";

/** A change a team is thinking of making, in the car's own terms. */
export interface WhatIfChange {
  massG: number;
  /** Drag at 20 m/s, in newtons. */
  dragN: number;
  /** Rolling resistance as a fraction of weight. */
  friction: number;
}

export interface WhatIfResult {
  /** The race time the changed car would run, from the model fitted to the team's runs. */
  timeS: number;
  /** Against the car as it is now; negative is faster. */
  deltaS: number;
  topSpeedMs: number;
  /** The change goes under the rules' minimum mass: faster on paper, a penalty at scrutineering. */
  underMass: boolean;
}

/**
 * The race time a changed car would run, next to the car as it is. Both are the same model with the
 * same fitted push, so the difference is the change's worth even when the absolute time is off by
 * the model's error.
 */
export function whatIf(car: CarFigures, calibration: Pick<Calibration, "impulseNs" | "friction">, change: WhatIfChange, minMassG: number | null): WhatIfResult {
  const now = simulate(car, calibration).timeS;
  const next = simulate({ massG: change.massG, dragN: change.dragN }, { impulseNs: calibration.impulseNs, friction: change.friction });
  return { timeS: next.timeS, deltaS: next.timeS - now, topSpeedMs: next.topSpeedMs, underMass: minMassG !== null && change.massG < minMassG };
}

/**
 * The ranges the simulator's controls cover, around the car as it is. The mass slider stops a gram
 * under the class minimum, far enough to show what being light would be worth and no further; with
 * no minimum in the rules it spans a few grams either side of the car.
 */
export function whatIfRanges(car: CarFigures, minMassG: number | null) {
  const floor = minMassG ?? Math.max(1, car.massG - 4);
  return {
    massG: { min: Math.floor((floor - 1) * 10) / 10, max: Math.ceil((Math.max(car.massG, floor) + 4) * 10) / 10, step: 0.1 },
    dragN: { min: Math.round(car.dragN * 0.5 * 1000) / 1000, max: Math.round(car.dragN * 1.3 * 1000) / 1000, step: 0.001 },
    friction: { min: 0.005, max: 0.06, step: 0.001 },
  };
}
