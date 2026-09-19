/**
 * Writes the example car as two GLB files, one per version, so the viewer has a real shape to open
 * before a team uploads its own. Millimetres, x from the nose to the tail, y up, z across.
 *
 * Every part is its own named node, spelled the way a team would name it in CAD, because the
 * viewer maps a click back to a part by that name. Curved shells are lofted and smooth-shaded;
 * wings, plates and fixings are flat-shaded, the way they read in the workshop.
 *
 * Run: node scripts/make-demo-car.mjs
 */
import { writeFileSync } from "node:fs";
import { buildGlb } from "./lib/glb.mjs";
import { fan, loft, naca, pitch, Surface } from "./lib/surface.mjs";

const PAINT = 0;
const CARBON = 1;
const RUBBER = 2;
const ALLOY = 3;
const BALSA = 4;

const MATERIALS = [
  { name: "paint", pbrMetallicRoughness: { baseColorFactor: [0.16, 0.36, 0.78, 1], metallicFactor: 0.25, roughnessFactor: 0.26 } },
  { name: "carbon", pbrMetallicRoughness: { baseColorFactor: [0.055, 0.06, 0.075, 1], metallicFactor: 0.35, roughnessFactor: 0.42 } },
  { name: "rubber", pbrMetallicRoughness: { baseColorFactor: [0.035, 0.035, 0.04, 1], metallicFactor: 0, roughnessFactor: 0.92 } },
  { name: "alloy", pbrMetallicRoughness: { baseColorFactor: [0.78, 0.8, 0.84, 1], metallicFactor: 0.95, roughnessFactor: 0.2 } },
  { name: "balsa", pbrMetallicRoughness: { baseColorFactor: [0.78, 0.66, 0.46, 1], metallicFactor: 0, roughnessFactor: 0.78 } },
];

const FLOOR = 11;
const WHEEL_R = 15;
const TYRE_W = 12;
const FRONT_AXLE = 42;
const REAR_AXLE = 168;
const INNER_Z = 26;

// ---------------------------------------------------------------- body

/**
 * One cross-section of the hull: a flat floor with a superellipse over it, which gives nearly
 * upright flanks, a soft shoulder and a rounded roof rather than a box with its corners knocked off.
 */
function hullRing(x, halfWidth, topY, { arc = 30, floorPoints = 8, power = 3.2 } = {}) {
  const ring = [];
  const height = topY - FLOOR;
  for (let k = 0; k < arc; k += 1) {
    const theta = (Math.PI * k) / (arc - 1);
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    ring.push([
      x,
      FLOOR + height * Math.abs(sin) ** (2 / power),
      halfWidth * Math.sign(cos) * Math.abs(cos) ** (2 / power),
    ]);
  }
  for (let k = 1; k < floorPoints; k += 1) {
    const f = k / floorPoints;
    ring.push([x, FLOOR, -halfWidth + 2 * halfWidth * f]);
  }
  return ring;
}

/** x, half width, top height. The waist between the axles is what stops it reading as a brick. */
const HULL = [
  [0, 2.0, 15.5],
  [5, 4.6, 18.4],
  [12, 7.6, 21.2],
  [21, 11.0, 23.8],
  [32, 14.2, 26.2],
  [44, 16.4, 28.6],
  [58, 17.4, 31.4],
  [72, 17.2, 34.2],
  [88, 16.8, 37.0],
  [104, 17.2, 39.8],
  [120, 18.8, 43.0],
  [134, 21.4, 46.6],
  [148, 24.0, 50.0],
  [160, 25.6, 52.4],
  [174, 26.0, 53.6],
  [188, 25.4, 53.0],
  [198, 24.0, 51.0],
  [206, 22.4, 48.0],
];

const NOSE_SECTIONS = 5;

function hull(sections) {
  const nose = new Surface(true);
  const body = new Surface(true);
  const rings = sections.map(([x, halfWidth, topY]) => hullRing(x, halfWidth, topY));
  loft(nose, rings.slice(0, NOSE_SECTIONS + 1), { capStart: true, capEnd: true });
  loft(body, rings.slice(NOSE_SECTIONS), { capStart: true, capEnd: true });
  return { nose, body };
}

// ---------------------------------------------------------------- wings

/** An aerofoil section in the x-y plane at one z, pitched about its leading edge. */
function foil(leadX, y, chord, thickness, angle, z, steps = 22) {
  const upper = [];
  const lower = [];
  for (let k = 0; k <= steps; k += 1) {
    // Cosine spacing packs points into the leading edge, where the curvature is.
    const f = (1 - Math.cos((Math.PI * k) / steps)) / 2;
    const half = naca(thickness, f) * chord;
    upper.push(pitch([leadX + f * chord, y + half, z], angle, leadX, y));
    lower.push(pitch([leadX + f * chord, y - half, z], angle, leadX, y));
  }
  // One closed loop: along the top, back along the bottom.
  return [...upper, ...lower.slice(1, -1).reverse()];
}

function wingElement(surface, { leadX, y, chord, thickness, angle, span, sweep = 0 }) {
  const half = span / 2;
  const rings = [];
  const steps = 10;
  for (let k = 0; k <= steps; k += 1) {
    const f = k / steps;
    const z = -half + span * f;
    // A little sweep and taper towards the tips, so it is not a straight extrusion.
    const taper = 1 - 0.14 * Math.abs(z / half) ** 2;
    rings.push(foil(leadX + sweep * Math.abs(z / half) ** 2, y, chord * taper, thickness, angle, z));
  }
  loft(surface, rings, { capStart: true, capEnd: true });
}

/** A flat plate with rounded outer corners: wing endplates and the diffuser sides. */
function plate(surface, { x0, x1, y0, y1, z, thickness, round = 4 }) {
  const outline = [];
  const push = (x, y) => outline.push([x, y]);
  const corner = (cx, cy, from, to) => {
    for (let k = 0; k <= 6; k += 1) {
      const a = from + ((to - from) * k) / 6;
      push(cx + Math.cos(a) * round, cy + Math.sin(a) * round);
    }
  };
  push(x0, y0);
  push(x1 - round, y0);
  corner(x1 - round, y0 + round, -Math.PI / 2, 0);
  push(x1, y1 - round);
  corner(x1 - round, y1 - round, 0, Math.PI / 2);
  push(x0 + round, y1);
  corner(x0 + round, y1 - round, Math.PI / 2, Math.PI);
  push(x0, y0 + round);

  const front = outline.map(([x, y]) => [x, y, z + thickness / 2]);
  const back = outline.map(([x, y]) => [x, y, z - thickness / 2]);
  loft(surface, [back, front], { capStart: true, capEnd: true });
}

// ---------------------------------------------------------------- round stock

/** A cylinder about the z axis, used for axles and the cartridge bore. */
function tube(surface, { cx, cy, z0, z1, radius, segments = 28, caps = true }) {
  const ring = (z) => {
    const points = [];
    for (let k = 0; k < segments; k += 1) {
      const a = (2 * Math.PI * k) / segments;
      points.push([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, z]);
    }
    return points;
  };
  loft(surface, [ring(z0), ring(z1)], { capStart: caps, capEnd: caps });
}

/**
 * A wheel: a tyre with rounded shoulders, an alloy rim set into it, a hub and five spokes. The
 * shoulders are what stop it reading as a hockey puck.
 */
function wheel(cx, z0, { radius = WHEEL_R, width = TYRE_W, shoulder = 2.6, segments = 40 } = {}) {
  const tyre = new Surface(true);
  const rim = new Surface(true);
  const z1 = z0 + width;

  // The tyre's cross-section, swept around the axle.
  const profile = [
    [radius - 4.5, z0],
    [radius - 1.2, z0],
    [radius - shoulder * 0.28, z0 + shoulder * 0.34],
    [radius, z0 + shoulder],
    [radius, z1 - shoulder],
    [radius - shoulder * 0.28, z1 - shoulder * 0.34],
    [radius - 1.2, z1],
    [radius - 4.5, z1],
  ];
  const rings = profile.map(([r, z]) => {
    const points = [];
    for (let k = 0; k < segments; k += 1) {
      const a = (2 * Math.PI * k) / segments;
      points.push([cx + Math.cos(a) * r, WHEEL_R + Math.sin(a) * r, z]);
    }
    return points;
  });
  loft(tyre, rings, { capStart: false, capEnd: false });
  fan(tyre, rings[0], true);
  fan(tyre, rings[rings.length - 1], false);

  // The rim sits just inside the tyre bead, with a hub and spokes across it.
  tube(rim, { cx, cy: WHEEL_R, z0: z0 + 1.4, z1: z1 - 1.4, radius: radius - 4.4, segments });
  tube(rim, { cx, cy: WHEEL_R, z0: z0 - 0.6, z1: z1 + 0.6, radius: 3.4, segments: 20 });
  for (let k = 0; k < 5; k += 1) {
    const a = (2 * Math.PI * k) / 5;
    const spoke = new Surface(false);
    const inner = 3.2;
    const outer = radius - 4.6;
    const halfWidth = 1.5;
    const along = [Math.cos(a), Math.sin(a)];
    const across = [-Math.sin(a), Math.cos(a)];
    const corner = (r, side, z) => [
      cx + along[0] * r + across[0] * side * halfWidth,
      WHEEL_R + along[1] * r + across[1] * side * halfWidth,
      z,
    ];
    const zA = z0 + 2.4;
    const zB = z1 - 2.4;
    const ringA = [corner(inner, -1, zA), corner(outer, -1, zA), corner(outer, 1, zA), corner(inner, 1, zA)];
    const ringB = [corner(inner, -1, zB), corner(outer, -1, zB), corner(outer, 1, zB), corner(inner, 1, zB)];
    loft(spoke, [ringA, ringB], { capStart: true, capEnd: true });
    const done = spoke.finish();
    // Fold the spoke into the rim surface: one part, one material, no extra draw call.
    const base = rim.positions.length / 3;
    rim.positions.push(...done.positions);
    rim.normals.push(...done.normals);
    for (const index of done.indices) rim.indices.push(base + index);
  }
  return { tyre, rim };
}

/** A teardrop pod beside the body, lofted from a run of rounded rings. */
function pod(zSign) {
  const surface = new Surface(true);
  const sections = [
    [104, 1.6, 2.4, 14],
    [116, 4.2, 5.6, 15],
    [130, 5.6, 7.4, 16],
    [146, 5.4, 7.0, 16],
    [158, 3.6, 4.8, 15],
    [166, 1.4, 2.0, 14],
  ];
  const rings = sections.map(([x, halfZ, halfY, cy]) => {
    const points = [];
    const count = 20;
    for (let k = 0; k < count; k += 1) {
      const a = (2 * Math.PI * k) / count;
      points.push([x, cy + Math.sin(a) * halfY, zSign * (20 + halfZ + Math.cos(a) * halfZ)]);
    }
    return points;
  });
  loft(surface, rings, { capStart: true, capEnd: true });
  return surface;
}

/** A rounded block: ballast and the tether guides. */
function block(surface, { x0, x1, y0, y1, z0, z1, round = 1.2 }) {
  const ring = (x) => {
    const points = [];
    const count = 16;
    const cy = (y0 + y1) / 2;
    const cz = (z0 + z1) / 2;
    const hy = (y1 - y0) / 2;
    const hz = (z1 - z0) / 2;
    for (let k = 0; k < count; k += 1) {
      const a = (2 * Math.PI * k) / count;
      const power = 3.4;
      points.push([
        x,
        cy + hy * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / power),
        cz + hz * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / power),
      ]);
    }
    return points;
  };
  loft(surface, [ring(x0 + round), ring(x1 - round)], { capStart: true, capEnd: true });
}

// ---------------------------------------------------------------- the car

function car({ noseStretch = 1, twoElementWing = true, pods = true, shroud = false } = {}) {
  const sections = HULL.map(([x, halfWidth, topY], index) =>
    index <= NOSE_SECTIONS ? [x * noseStretch, halfWidth, topY] : [x, halfWidth, topY],
  );
  const { nose, body } = hull(sections);
  const parts = [
    { name: "nose_cone", primitives: [{ surface: nose, material: PAINT }] },
    { name: "body_main", primitives: [{ surface: body, material: PAINT }] },
  ];

  // Front wing: one element, two endplates, two pylons down to the nose.
  const frontWing = new Surface(true);
  wingElement(frontWing, { leadX: 14, y: 8.5, chord: 25, thickness: 0.16, angle: -6, span: 64, sweep: 4 });
  const frontFlat = new Surface(false);
  for (const z of [-32, 32]) plate(frontFlat, { x0: 15, x1: 37, y0: 5.4, y1: 16.5, z, thickness: 2.2, round: 3 });
  for (const z of [-7.5, 7.5]) block(frontFlat, { x0: 20, x1: 33, y0: 9, y1: 17.5, z0: z - 1.5, z1: z + 1.5, round: 0.8 });
  parts.push({ name: "front_wing", primitives: [{ surface: frontWing, material: CARBON }, { surface: frontFlat, material: CARBON }] });

  // Rear wing: a main plane, an upper flap on the newer car, endplates and a pylon.
  const rearWing = new Surface(true);
  wingElement(rearWing, { leadX: 173, y: 48.5, chord: 27, thickness: 0.14, angle: 10, span: 58, sweep: -3 });
  if (twoElementWing) wingElement(rearWing, { leadX: 182, y: 56, chord: 13, thickness: 0.12, angle: 21, span: 54 });
  const rearFlat = new Surface(false);
  for (const z of [-29, 29]) plate(rearFlat, { x0: 171, x1: 199, y0: 44.5, y1: 60.5, z, thickness: 2.2, round: 4 });
  block(rearFlat, { x0: 175, x1: 193, y0: 44, y1: 52, z0: -2.4, z1: 2.4, round: 1 });
  parts.push({ name: "rear_wing", primitives: [{ surface: rearWing, material: CARBON }, { surface: rearFlat, material: CARBON }] });

  if (pods) {
    parts.push({ name: "side_pod_left", primitives: [{ surface: pod(-1), material: PAINT }] });
    parts.push({ name: "side_pod_right", primitives: [{ surface: pod(1), material: PAINT }] });
  }

  if (shroud) {
    const shroudSurface = new Surface(true);
    const rings = [
      [150, 20, 30],
      [160, 25, 44],
      [172, 27, 50],
      [184, 26, 48],
      [194, 23, 42],
    ].map(([x, halfWidth, topY]) => hullRing(x, halfWidth, topY, { arc: 22, floorPoints: 6 }));
    loft(shroudSurface, rings, { capStart: true, capEnd: true });
    parts.push({ name: "rear_shroud", primitives: [{ surface: shroudSurface, material: CARBON }] });
  }

  // The gas chamber, bored into the tail.
  const cartridge = new Surface(true);
  tube(cartridge, { cx: 0, cy: 0, z0: 0, z1: 1, radius: 1, caps: false });
  cartridge.positions.length = 0;
  cartridge.normals.length = 0;
  cartridge.indices.length = 0;
  cartridge.lookup.clear();
  {
    const bore = (radius, x) => {
      const points = [];
      for (let k = 0; k < 28; k += 1) {
        const a = (2 * Math.PI * k) / 28;
        points.push([x, 34 + Math.sin(a) * radius, Math.cos(a) * radius]);
      }
      return points;
    };
    // Outer wall from the tail forward, then back out along the inner wall: an open tube with a face.
    loft(cartridge, [bore(11.4, 206), bore(11.4, 182)], { capStart: false, capEnd: true });
    loft(cartridge, [bore(9.9, 182), bore(9.9, 206)], { capStart: false, capEnd: false });
    const outer = bore(11.4, 206);
    const inner = bore(9.9, 206);
    for (let k = 0; k < outer.length; k += 1) {
      const j = (k + 1) % outer.length;
      cartridge.quad(outer[k], inner[k], inner[j], outer[j]);
    }
  }
  parts.push({ name: "cartridge_housing", primitives: [{ surface: cartridge, material: ALLOY }] });

  // Diffuser under the tail.
  const diffuser = new Surface(false);
  {
    const ring = (x, y, halfWidth) => [
      [x, y, -halfWidth],
      [x, y, halfWidth],
      [x, y - 1.8, halfWidth],
      [x, y - 1.8, -halfWidth],
    ];
    loft(diffuser, [ring(172, 10.6, 20), ring(186, 12.4, 21), ring(198, 15.6, 21), ring(207, 18.4, 20)], { capStart: true, capEnd: true });
  }
  parts.push({ name: "diffuser", primitives: [{ surface: diffuser, material: CARBON }] });

  // Wheels, axles, guides and ballast.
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
    tube(axle, { cx, cy: WHEEL_R, z0: -INNER_Z - TYRE_W - 1, z1: INNER_Z + TYRE_W + 1, radius: 1.6, segments: 20 });
    parts.push({ name, primitives: [{ surface: axle, material: ALLOY }] });
  }

  for (const [name, x0] of [["tether_guide_front", 62], ["tether_guide_rear", 140]]) {
    const guide = new Surface(true);
    block(guide, { x0, x1: x0 + 13, y0: 4.4, y1: 11.6, z0: -3.4, z1: 3.4, round: 1.4 });
    parts.push({ name, primitives: [{ surface: guide, material: ALLOY }] });
  }

  const ballast = new Surface(true);
  block(ballast, { x0: 86, x1: 104, y0: 12, y1: 20, z0: -8, z1: 8, round: 1.2 });
  parts.push({ name: "ballast", primitives: [{ surface: ballast, material: BALSA }] });

  return buildGlb(parts, MATERIALS);
}

const v4 = car({ noseStretch: 1, twoElementWing: true, pods: true, shroud: false });
const v3 = car({ noseStretch: 1.16, twoElementWing: false, pods: false, shroud: true });
writeFileSync(new URL("../public/demo/car-v4.glb", import.meta.url), v4);
writeFileSync(new URL("../public/demo/car-v3.glb", import.meta.url), v3);
console.log(`car-v4.glb ${Math.round(v4.length / 1024)} kB · car-v3.glb ${Math.round(v3.length / 1024)} kB`);
