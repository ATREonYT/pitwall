/**
 * The example car, as named parts. An open-wheel single seater at the scale this class builds:
 * 210 mm long, a slim nose on front-wing pylons, a cockpit with a halo, sidepods with an undercut,
 * an airbox behind the driver, an engine cover tapering to the tail, and a rear wing on twin
 * pylons. Millimetres, x from the nose to the tail, y up, z across.
 *
 * Curved shells are lofted and smooth-shaded; plates, wings and fixings are flat-shaded.
 */
import { fan, loft, naca, pitch, Surface } from "./surface.mjs";

export const PAINT = 0;
export const CARBON = 1;
export const RUBBER = 2;
export const ALLOY = 3;
export const TRIM = 4;

export const MATERIALS = [
  { name: "paint", pbrMetallicRoughness: { baseColorFactor: [0.13, 0.33, 0.76, 1], metallicFactor: 0.2, roughnessFactor: 0.24 } },
  { name: "carbon", pbrMetallicRoughness: { baseColorFactor: [0.05, 0.055, 0.07, 1], metallicFactor: 0.4, roughnessFactor: 0.38 } },
  { name: "rubber", pbrMetallicRoughness: { baseColorFactor: [0.033, 0.033, 0.038, 1], metallicFactor: 0, roughnessFactor: 0.93 } },
  { name: "alloy", pbrMetallicRoughness: { baseColorFactor: [0.8, 0.82, 0.86, 1], metallicFactor: 0.96, roughnessFactor: 0.18 } },
  { name: "trim", pbrMetallicRoughness: { baseColorFactor: [0.86, 0.72, 0.22, 1], metallicFactor: 0.3, roughnessFactor: 0.35 } },
];

const WHEEL_R = 16;
const TYRE_W = 14;
const FRONT_AXLE = 48;
const REAR_AXLE = 170;
const INNER_Z = 25;

/** A rounded rectangle ring in the y-z plane at one x: the shape most of this car is made of. */
function ring(x, { cy, halfY, halfZ, power = 3.2, count = 28, flatBottom = null }) {
  const points = [];
  for (let k = 0; k < count; k += 1) {
    const a = (2 * Math.PI * k) / count;
    const y = cy + halfY * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / power);
    const z = halfZ * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / power);
    points.push([x, flatBottom !== null ? Math.max(y, flatBottom) : y, z]);
  }
  return points;
}

/** Skins a list of [x, {…ring}] into one smooth shell. */
function shell(sections, { capStart = true, capEnd = true, count = 28 } = {}) {
  const surface = new Surface(true);
  loft(surface, sections.map(([x, spec]) => ring(x, { ...spec, count })), { capStart, capEnd });
  return surface;
}

// ---------------------------------------------------------------- pieces

function nose(stretch) {
  const s = (x) => 62 - (62 - x) * stretch;
  return shell([
    [s(0), { cy: 17, halfY: 2.2, halfZ: 2.6 }],
    [s(8), { cy: 17.5, halfY: 3.6, halfZ: 4.4 }],
    [s(20), { cy: 18.5, halfY: 5.4, halfZ: 6.6 }],
    [s(34), { cy: 20.5, halfY: 7.2, halfZ: 9.0 }],
    [s(48), { cy: 23, halfY: 8.8, halfZ: 11.4 }],
    [62, { cy: 26, halfY: 10.4, halfZ: 13.6 }],
  ]);
}

function monocoque() {
  return shell([
    [62, { cy: 26, halfY: 10.4, halfZ: 13.6 }],
    [76, { cy: 26.5, halfY: 11.6, halfZ: 15.6, flatBottom: 10 }],
    [90, { cy: 26, halfY: 12.4, halfZ: 17.0, flatBottom: 9.5 }],
    [102, { cy: 25.5, halfY: 12.0, halfZ: 17.6, flatBottom: 9.5 }],
    [116, { cy: 25.5, halfY: 11.6, halfZ: 17.6, flatBottom: 9.5 }],
    [126, { cy: 26.5, halfY: 12.4, halfZ: 17.0, flatBottom: 9.5 }],
  ]);
}

/** The scoop the driver sits in: a rim around an opening, with the floor of the tub below it. */
function cockpit() {
  const surface = new Surface(true);
  const outer = [
    [96, { cy: 33, halfY: 3.0, halfZ: 11.0 }],
    [104, { cy: 34, halfY: 3.4, halfZ: 12.2 }],
    [114, { cy: 34, halfY: 3.4, halfZ: 12.2 }],
    [122, { cy: 33, halfY: 3.0, halfZ: 10.4 }],
  ];
  loft(surface, outer.map(([x, spec]) => ring(x, { ...spec, count: 24 })), { capStart: true, capEnd: true });
  return surface;
}

function airbox() {
  return shell([
    [123, { cy: 34, halfY: 4.6, halfZ: 8.4 }],
    [131, { cy: 41, halfY: 9.6, halfZ: 9.4 }],
    [140, { cy: 43.5, halfY: 11.0, halfZ: 8.8 }],
    [152, { cy: 40, halfY: 8.0, halfZ: 7.2 }],
  ], { count: 22 });
}

function engineCover() {
  return shell([
    [126, { cy: 26.5, halfY: 12.4, halfZ: 17.0, flatBottom: 9.5 }],
    [140, { cy: 27, halfY: 13.5, halfZ: 17.4, flatBottom: 9.5 }],
    [156, { cy: 26, halfY: 12.6, halfZ: 15.4, flatBottom: 9.5 }],
    [172, { cy: 24, halfY: 10.4, halfZ: 12.0, flatBottom: 9.5 }],
    [188, { cy: 21.5, halfY: 7.6, halfZ: 8.4, flatBottom: 9.5 }],
    [200, { cy: 19.5, halfY: 5.4, halfZ: 5.6, flatBottom: 9.5 }],
    [206, { cy: 18.5, halfY: 4.2, halfZ: 4.2, flatBottom: 9.5 }],
  ]);
}

/** A sidepod: a wide inlet that narrows and undercuts towards the rear wheel. */
function sidepod(sign) {
  const surface = new Surface(true);
  const sections = [
    [92, 22.5, 6.4, 19.5, 6.0],
    [102, 26.5, 9.0, 21.5, 8.6],
    [118, 28.0, 9.6, 22.0, 9.2],
    [136, 26.5, 8.4, 22.5, 7.8],
    [152, 22.5, 6.0, 23.5, 5.4],
    [164, 18.0, 3.4, 24.5, 3.0],
  ];
  const rings = sections.map(([x, cz, halfZ, cy, halfY]) => {
    const points = [];
    const count = 22;
    for (let k = 0; k < count; k += 1) {
      const a = (2 * Math.PI * k) / count;
      const power = 3.0;
      points.push([
        x,
        cy + halfY * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / power),
        sign * (cz + halfZ * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / power)),
      ]);
    }
    return points;
  });
  loft(surface, rings, { capStart: true, capEnd: true });
  return surface;
}

/** The plank the whole car sits on. */
function floor() {
  const surface = new Surface(false);
  const plate = (x, halfZ, y) => [
    [x, y, -halfZ],
    [x, y, halfZ],
    [x, y - 2, halfZ],
    [x, y - 2, -halfZ],
  ];
  loft(surface, [plate(30, 13, 9), plate(70, 17, 9), plate(110, 25, 9), plate(150, 26, 9), plate(178, 24, 9.6), plate(198, 20, 12.5), plate(207, 17, 15)], { capStart: true, capEnd: true });
  return surface;
}

function wingElement(surface, { leadX, y, chord, thickness, angle, span, sweep = 0, steps = 10 }) {
  const half = span / 2;
  const rings = [];
  for (let k = 0; k <= steps; k += 1) {
    const z = -half + span * (k / steps);
    const taper = 1 - 0.16 * Math.abs(z / half) ** 2;
    const profile = [];
    const upper = [];
    const lower = [];
    const fine = 20;
    for (let i = 0; i <= fine; i += 1) {
      const f = (1 - Math.cos((Math.PI * i) / fine)) / 2;
      const halfT = naca(thickness, f) * chord * taper;
      const lead = leadX + sweep * Math.abs(z / half) ** 2;
      upper.push(pitch([lead + f * chord * taper, y + halfT, z], angle, lead, y));
      lower.push(pitch([lead + f * chord * taper, y - halfT, z], angle, lead, y));
    }
    profile.push(...upper, ...lower.slice(1, -1).reverse());
    rings.push(profile);
  }
  loft(surface, rings, { capStart: true, capEnd: true });
}

/** A flat plate with rounded outer corners, extruded across z. */
function plate(surface, { x0, x1, y0, y1, z, thickness, round = 4 }) {
  const outline = [];
  const push = (x, y) => outline.push([x, y]);
  const arc = (cx, cy, from, to) => {
    for (let k = 0; k <= 6; k += 1) {
      const a = from + ((to - from) * k) / 6;
      push(cx + Math.cos(a) * round, cy + Math.sin(a) * round);
    }
  };
  push(x0, y0);
  push(x1 - round, y0);
  arc(x1 - round, y0 + round, -Math.PI / 2, 0);
  push(x1, y1 - round);
  arc(x1 - round, y1 - round, 0, Math.PI / 2);
  push(x0 + round, y1);
  arc(x0 + round, y1 - round, Math.PI / 2, Math.PI);
  push(x0, y0 + round);
  loft(
    surface,
    [outline.map(([x, y]) => [x, y, z - thickness / 2]), outline.map(([x, y]) => [x, y, z + thickness / 2])],
    { capStart: true, capEnd: true },
  );
}

/** A round bar following a path of points: the halo and the wing pylons. */
function sweepTube(surface, path, radius, segments = 12) {
  const rings = path.map((point, index) => {
    const next = path[Math.min(index + 1, path.length - 1)];
    const prev = path[Math.max(index - 1, 0)];
    const dir = [next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]];
    const length = Math.hypot(...dir) || 1;
    const forward = dir.map((value) => value / length);
    const reference = Math.abs(forward[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const right = [
      forward[1] * reference[2] - forward[2] * reference[1],
      forward[2] * reference[0] - forward[0] * reference[2],
      forward[0] * reference[1] - forward[1] * reference[0],
    ];
    const rl = Math.hypot(...right) || 1;
    const r = right.map((value) => value / rl);
    const up = [
      r[1] * forward[2] - r[2] * forward[1],
      r[2] * forward[0] - r[0] * forward[2],
      r[0] * forward[1] - r[1] * forward[0],
    ];
    const points = [];
    for (let k = 0; k < segments; k += 1) {
      const a = (2 * Math.PI * k) / segments;
      points.push([
        point[0] + (r[0] * Math.cos(a) + up[0] * Math.sin(a)) * radius,
        point[1] + (r[1] * Math.cos(a) + up[1] * Math.sin(a)) * radius,
        point[2] + (r[2] * Math.cos(a) + up[2] * Math.sin(a)) * radius,
      ]);
    }
    return points;
  });
  loft(surface, rings, { capStart: true, capEnd: true });
}

function tube(surface, { cx, cy, z0, z1, radius, segments = 24, caps = true }) {
  const at = (z) => {
    const points = [];
    for (let k = 0; k < segments; k += 1) {
      const a = (2 * Math.PI * k) / segments;
      points.push([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, z]);
    }
    return points;
  };
  loft(surface, [at(z0), at(z1)], { capStart: caps, capEnd: caps });
}

function wheel(cx, z0) {
  const tyre = new Surface(true);
  const rim = new Surface(true);
  const z1 = z0 + TYRE_W;
  const shoulder = 3.0;
  const profile = [
    [WHEEL_R - 5.0, z0],
    [WHEEL_R - 1.4, z0],
    [WHEEL_R - shoulder * 0.26, z0 + shoulder * 0.32],
    [WHEEL_R, z0 + shoulder],
    [WHEEL_R, z1 - shoulder],
    [WHEEL_R - shoulder * 0.26, z1 - shoulder * 0.32],
    [WHEEL_R - 1.4, z1],
    [WHEEL_R - 5.0, z1],
  ];
  const segments = 40;
  const rings = profile.map(([r, z]) => {
    const points = [];
    for (let k = 0; k < segments; k += 1) {
      const a = (2 * Math.PI * k) / segments;
      points.push([cx + Math.cos(a) * r, WHEEL_R + Math.sin(a) * r, z]);
    }
    return points;
  });
  loft(tyre, rings);
  fan(tyre, rings[0], true);
  fan(tyre, rings[rings.length - 1], false);

  tube(rim, { cx, cy: WHEEL_R, z0: z0 + 1.6, z1: z1 - 1.6, radius: WHEEL_R - 4.9, segments });
  tube(rim, { cx, cy: WHEEL_R, z0: z0 - 0.8, z1: z1 + 0.8, radius: 3.6, segments: 18 });
  for (let k = 0; k < 6; k += 1) {
    const a = (2 * Math.PI * k) / 6;
    const along = [Math.cos(a), Math.sin(a)];
    const across = [-Math.sin(a), Math.cos(a)];
    const at = (r, side, z) => [
      cx + along[0] * r + across[0] * side * 1.6,
      WHEEL_R + along[1] * r + across[1] * side * 1.6,
      z,
    ];
    const zA = z0 + 3.2;
    const zB = z1 - 3.2;
    const spoke = new Surface(false);
    loft(
      spoke,
      [
        [at(3.4, -1, zA), at(WHEEL_R - 5.1, -1, zA), at(WHEEL_R - 5.1, 1, zA), at(3.4, 1, zA)],
        [at(3.4, -1, zB), at(WHEEL_R - 5.1, -1, zB), at(WHEEL_R - 5.1, 1, zB), at(3.4, 1, zB)],
      ],
      { capStart: true, capEnd: true },
    );
    merge(rim, spoke);
  }
  return { tyre, rim };
}

/** Folds one surface into another, so a part stays a single mesh per material. */
function merge(into, from) {
  const done = from.finish();
  const base = into.positions.length / 3;
  into.positions.push(...done.positions);
  into.normals.push(...done.normals);
  for (const index of done.indices) into.indices.push(base + index);
}

// ---------------------------------------------------------------- assembly

export function buildCarParts({ noseStretch = 1, twoElementRearWing = true, halo = true, sidepods = true, engineCoverFin = true } = {}) {
  const parts = [];

  parts.push({ name: "nose_cone", primitives: [{ surface: nose(noseStretch), material: PAINT }] });
  parts.push({ name: "monocoque", primitives: [{ surface: monocoque(), material: PAINT }] });
  parts.push({ name: "cockpit_surround", primitives: [{ surface: cockpit(), material: CARBON }] });
  parts.push({ name: "airbox", primitives: [{ surface: airbox(), material: PAINT }] });

  const cover = engineCover();
  if (engineCoverFin) {
    const fin = new Surface(false);
    plate(fin, { x0: 158, x1: 200, y0: 24, y1: 34, z: 0, thickness: 1.6, round: 3 });
    parts.push({ name: "engine_cover", primitives: [{ surface: cover, material: PAINT }, { surface: fin, material: PAINT }] });
  } else {
    parts.push({ name: "engine_cover", primitives: [{ surface: cover, material: PAINT }] });
  }

  if (sidepods) {
    parts.push({ name: "sidepod_left", primitives: [{ surface: sidepod(-1), material: PAINT }] });
    parts.push({ name: "sidepod_right", primitives: [{ surface: sidepod(1), material: PAINT }] });
  }

  parts.push({ name: "floor_plank", primitives: [{ surface: floor(), material: CARBON }] });

  // Front wing: two elements across the full width, endplates, and two pylons up to the nose.
  const frontWing = new Surface(true);
  wingElement(frontWing, { leadX: 2, y: 6.5, chord: 21, thickness: 0.14, angle: -4, span: 62, sweep: 4 });
  wingElement(frontWing, { leadX: 16, y: 10.8, chord: 12, thickness: 0.13, angle: -15, span: 56, sweep: 3 });
  const frontFlat = new Surface(false);
  for (const z of [-31, 31]) plate(frontFlat, { x0: 1, x1: 30, y0: 3.6, y1: 17, z, thickness: 2.2, round: 4 });
  for (const z of [-6, 6]) {
    const pylon = new Surface(false);
    sweepTube(pylon, [[14, 10, z], [20, 15, z], [26, 19, z]], 1.6, 8);
    merge(frontFlat, pylon);
  }
  parts.push({ name: "front_wing", primitives: [{ surface: frontWing, material: CARBON }, { surface: frontFlat, material: CARBON }] });

  // Rear wing: a main plane, a flap on the newer car, endplates and twin pylons.
  const rearWing = new Surface(true);
  wingElement(rearWing, { leadX: 176, y: 52, chord: 26, thickness: 0.12, angle: 10, span: 66, sweep: -2 });
  if (twoElementRearWing) wingElement(rearWing, { leadX: 186, y: 60, chord: 13, thickness: 0.11, angle: 22, span: 62 });
  const rearFlat = new Surface(false);
  for (const z of [-33, 33]) plate(rearFlat, { x0: 172, x1: 204, y0: 46, y1: 64, z, thickness: 2.2, round: 4 });
  for (const z of [-7, 7]) {
    const pylon = new Surface(false);
    sweepTube(pylon, [[186, 26, z], [184, 38, z], [181, 50, z]], 2.0, 10);
    merge(rearFlat, pylon);
  }
  parts.push({ name: "rear_wing", primitives: [{ surface: rearWing, material: CARBON }, { surface: rearFlat, material: CARBON }] });

  if (halo) {
    const haloSurface = new Surface(true);
    const arc = (sign) => {
      const path = [];
      for (let k = 0; k <= 12; k += 1) {
        const f = k / 12;
        const angle = Math.PI * (0.08 + 0.84 * f);
        path.push([109 - Math.cos(angle) * 17, 36.5 + Math.sin(angle) * 5.5, sign * (2 + Math.sin(Math.PI * f) * 12.5)]);
      }
      return path;
    };
    sweepTube(haloSurface, arc(-1), 1.5, 10);
    const right = new Surface(true);
    sweepTube(right, arc(1), 1.5, 10);
    merge(haloSurface, right);
    const post = new Surface(true);
    sweepTube(post, [[92, 27, 0], [92.5, 33, 0], [93, 40, 0]], 1.6, 10);
    merge(haloSurface, post);
    parts.push({ name: "halo", primitives: [{ surface: haloSurface, material: ALLOY }] });
  }

  const helmet = new Surface(true);
  loft(
    helmet,
    [
      [108, { cy: 34, halfY: 1.6, halfZ: 4.0 }],
      [111, { cy: 35.5, halfY: 4.0, halfZ: 5.2 }],
      [115, { cy: 36, halfY: 4.6, halfZ: 5.4 }],
      [119, { cy: 35, halfY: 3.6, halfZ: 4.6 }],
      [121, { cy: 34, halfY: 1.8, halfZ: 3.0 }],
    ].map(([x, spec]) => ring(x, { ...spec, count: 20, power: 2.2 })),
    { capStart: true, capEnd: true },
  );
  parts.push({ name: "driver_helmet", primitives: [{ surface: helmet, material: TRIM }] });

  for (const [name, cx, zInner] of [
    ["wheel_front_left", FRONT_AXLE, -INNER_Z - TYRE_W],
    ["wheel_front_right", FRONT_AXLE, INNER_Z],
    ["wheel_rear_left", REAR_AXLE, -INNER_Z - TYRE_W],
    ["wheel_rear_right", REAR_AXLE, INNER_Z],
  ]) {
    const { tyre, rim } = wheel(cx, zInner);
    parts.push({ name, primitives: [{ surface: tyre, material: RUBBER }, { surface: rim, material: ALLOY }] });
  }

  for (const [name, cx] of [["axle_front", FRONT_AXLE], ["axle_rear", REAR_AXLE]]) {
    const axle = new Surface(true);
    tube(axle, { cx, cy: WHEEL_R, z0: -INNER_Z - TYRE_W - 1, z1: INNER_Z + TYRE_W + 1, radius: 1.8, segments: 18 });
    parts.push({ name, primitives: [{ surface: axle, material: ALLOY }] });
  }

  const cartridge = new Surface(true);
  {
    const bore = (radius, x) => {
      const points = [];
      for (let k = 0; k < 24; k += 1) {
        const a = (2 * Math.PI * k) / 24;
        points.push([x, 18.5 + Math.sin(a) * radius, Math.cos(a) * radius]);
      }
      return points;
    };
    loft(cartridge, [bore(4.4, 206), bore(4.4, 186)], { capStart: false, capEnd: true });
    loft(cartridge, [bore(3.2, 186), bore(3.2, 206)], { capStart: false, capEnd: false });
    const outer = bore(4.4, 206);
    const inner = bore(3.2, 206);
    for (let k = 0; k < outer.length; k += 1) {
      const j = (k + 1) % outer.length;
      cartridge.quad(outer[k], inner[k], inner[j], outer[j]);
    }
  }
  parts.push({ name: "cartridge_housing", primitives: [{ surface: cartridge, material: ALLOY }] });

  for (const [name, x0] of [["tether_guide_front", 70], ["tether_guide_rear", 150]]) {
    const guide = new Surface(true);
    loft(
      guide,
      [ring(x0, { cy: 6.6, halfY: 2.6, halfZ: 3.0, count: 14 }), ring(x0 + 12, { cy: 6.6, halfY: 2.6, halfZ: 3.0, count: 14 })],
      { capStart: true, capEnd: true },
    );
    parts.push({ name, primitives: [{ surface: guide, material: ALLOY }] });
  }

  const ballast = new Surface(true);
  loft(
    ballast,
    [ring(78, { cy: 13, halfY: 3.2, halfZ: 7.0, count: 14 }), ring(92, { cy: 13, halfY: 3.2, halfZ: 7.0, count: 14 })],
    { capStart: true, capEnd: true },
  );
  parts.push({ name: "ballast", primitives: [{ surface: ballast, material: ALLOY }] });

  return parts;
}
