/**
 * The sample car's measurements, apart from its geometry so a page can quote them without loading
 * three. They are the Falcon 07's, from its 1:1 drawings: 210 long, 65 wide across the wheels, 58
 * high to the top of the rear wing endplates, a 128 wheelbase with the front axle 38 back from the
 * front of the car, 28 mm wheels 15 wide, a 62 mm front wing and a 48.6 mm rear wing, and the
 * cartridge chamber 19.5 across and 50 deep with its centre 26 above the track.
 */
export const RACE_CAR = {
  length: 210,
  width: 65,
  height: 58,
  wheelRadius: 14,
  wheelWidth: 15,
  frontAxleX: -67,
  rearAxleX: 61,
  frontWingSpan: 62,
  rearWingSpan: 48.6,
  chamber: { centreY: 26, hole: 9.75, depth: 50 },
} as const;

/** A point on the drawings, measured back from the front of the car, as x in the model. */
export const fromFront = (mm: number) => mm - RACE_CAR.length / 2;

/** Where the bodywork starts and ends along the car; the livery maps its u across this span. */
export const BODY_SPAN = { x0: fromFront(2.4), x1: fromFront(210) } as const;

/** u on the livery for a point along the car. */
export const liveryU = (x: number) => (x - BODY_SPAN.x0) / (BODY_SPAN.x1 - BODY_SPAN.x0);
