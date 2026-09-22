/**
 * The sample car's measurements, apart from its geometry so a page can quote them without loading
 * three. The class judges on these, and the sample team's records quote them: 210 long, 65 wide
 * across the wheels, 58 high to the top of the rear wing, a 128 wheelbase, 29 mm wheels and a
 * 52 mm rear wing.
 */
export const RACE_CAR = {
  length: 210,
  width: 65,
  height: 58,
  wheelRadius: 14.5,
  frontAxleX: -64,
  rearAxleX: 64,
  rearWingSpan: 52,
  chamber: { centreY: 30, radius: 12.75, hole: 9.75, depth: 62 },
} as const;

/** Where the bodywork starts and ends along the car; the livery maps its u across this span. */
export const BODY_SPAN = { x0: -104.1, x1: 105 } as const;

/** u on the livery for a point along the car. */
export const liveryU = (x: number) => (x - BODY_SPAN.x0) / (BODY_SPAN.x1 - BODY_SPAN.x0);
