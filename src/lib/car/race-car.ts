import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BODY_SPAN, fromFront as X, liveryU, RACE_CAR } from "@/lib/car/race-dims";

/**
 * The sample team's car, the Falcon 07, modelled from its 1:1 drawings (side, plan and rear): a
 * white nose over a two-element front wing, a monocoque that widens into sidepods with an intake at
 * each front corner, an engine cover that rises behind the cockpit into the square tail round the
 * gas cartridge, and a rear wing carried on two swan-neck blades and a centre fin between tall
 * endplates. The figures in the tables are read off those drawings, in millimetres back from the
 * front of the car; `X` turns one into the model's x. x runs from the nose (−) to the tail (+),
 * y up from the track, z across the car.
 *
 * The car the site shows (v4, public/demo/car-v4.glb) is the model Claude Design made from the same
 * drawings, taken in as exported (scripts/adopt-car.mjs). This source builds the team's earlier v3
 * file, and its v4 is the same car held to the same figures, so a test can check the drawings'
 * numbers in code.
 *
 * Geometry only, so it builds anywhere three does. Materials come from the caller: the browser
 * paints the livery on a canvas (livery.ts), a test can pass plain colours.
 */

export type RaceCarVersion = "v4" | "v3";

export interface RaceCarMaterials {
  /** The painted bodywork, mapped with the livery. */
  paint: THREE.Material;
  carbon: THREE.Material;
  rubber: THREE.Material;
  rim: THREE.Material;
  /** Small details in the signal colour: the stripe on each tyre and along each sidepod. */
  accent: THREE.Material;
  /** The machined cap over each hub. */
  chrome: THREE.Material;
  steel: THREE.Material;
  helmet: THREE.Material;
  visor: THREE.Material;
  /** The gas cartridge inside the chamber. */
  canister: THREE.Material;
  /** Openings: the inside of the chamber and the sidepod intakes. */
  bore: THREE.Material;
  /** The decal atlas, when there is one. */
  decals?: THREE.Material;
}

/** Where each decal sits on the atlas texture, as [u0, v0, u1, v1]. */
export type DecalRegions = Record<DecalKey, [number, number, number, number]>;
export type DecalKey = "roundel" | "noseNumber" | "noseMark" | "stripe" | "wordmark" | "wordmarkLine" | "markWordmark";

export { BODY_SPAN, liveryU, RACE_CAR } from "@/lib/car/race-dims";

/** Monotone cubic interpolation (Fritsch–Carlson): smooth through every point, never overshooting. */
function monotone(xs: number[], ys: number[]): (x: number) => number {
  const n = xs.length;
  const d: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i += 1) d.push((ys[i + 1]! - ys[i]!) / (xs[i + 1]! - xs[i]!));
  m.push(d[0]!);
  for (let i = 1; i < n - 1; i += 1) m.push(d[i - 1]! * d[i]! <= 0 ? 0 : (d[i - 1]! + d[i]!) / 2);
  m.push(d[n - 2]!);
  for (let i = 0; i < n - 1; i += 1) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i]! / d[i]!;
    const b = m[i + 1]! / d[i]!;
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      m[i] = t * a * d[i]!;
      m[i + 1] = t * b * d[i]!;
    }
  }
  return (x: number) => {
    if (x <= xs[0]!) return ys[0]!;
    if (x >= xs[n - 1]!) return ys[n - 1]!;
    let i = 0;
    while (x > xs[i + 1]!) i += 1;
    const h = xs[i + 1]! - xs[i]!;
    const t = (x - xs[i]!) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i]! + (t3 - 2 * t2 + t) * h * m[i]! + (-2 * t3 + 3 * t2) * ys[i + 1]! + (t3 - t2) * h * m[i + 1]!;
  };
}

const signPow = (value: number, power: number) => Math.sign(value) * Math.abs(value) ** power;

interface Station {
  x: number;
  /** Half the width, across z. */
  a: number;
  /** Bottom and top of the section. */
  y0: number;
  y1: number;
  /** Superellipse exponents above and below the section's middle: 2 is round, 4 a rounded square. */
  nt: number;
  nb: number;
}

/**
 * The spine from the nose to the tail face: nose, monocoque, cockpit, the engine cover rising
 * behind the helmet, and the square tail round the chamber. The v3 nose came to a finer point; v4
 * put a fillet on it after two broke on the rig.
 */
function stations(version: RaceCarVersion): Station[] {
  const s = (x: number, a: number, y0: number, y1: number, nt: number, nb: number): Station => ({ x: X(x), a, y0, y1, nt, nb });
  const nose = version === "v4" ? [s(2.4, 1.5, 11.0, 13.5, 2, 2), s(4, 2.7, 10.65, 14.7, 2.1, 2.2)] : [s(2.4, 1.05, 11.3, 13.1, 2, 2), s(4, 2.1, 10.8, 14.4, 2.1, 2.2)];
  return [
    ...nose,
    s(6, 3.3, 10.8, 15.5, 2.2, 2.3),
    s(9, 4.0, 10.9, 16.4, 2.2, 2.3),
    s(12, 4.45, 10.85, 17.1, 2.25, 2.35),
    s(16, 5.1, 10.2, 18.1, 2.3, 2.4),
    s(20, 5.6, 9.3, 18.9, 2.3, 2.45),
    s(24, 5.95, 8.5, 19.7, 2.35, 2.5),
    s(30, 6.45, 7.95, 20.95, 2.4, 2.6),
    s(38, 7.0, 7.6, 22.2, 2.45, 2.7),
    s(46, 7.6, 7.4, 23.5, 2.5, 2.8),
    s(54, 8.2, 7.2, 24.5, 2.5, 2.9),
    s(62, 8.7, 7.0, 25.5, 2.5, 3.0),
    s(70, 9.2, 6.8, 26.5, 2.5, 3.0),
    s(78, 9.75, 6.6, 27.5, 2.5, 3.0),
    s(86, 10.25, 6.25, 28.5, 2.5, 3.1),
    s(92, 10.6, 6.15, 29.2, 2.5, 3.2),
    s(98, 10.8, 6.1, 29.65, 2.5, 3.3),
    s(106, 10.9, 6.1, 29.35, 2.5, 3.3),
    s(112, 10.9, 6.1, 29.6, 2.55, 3.4),
    s(116, 10.9, 6.1, 30.6, 2.6, 3.4),
    s(120, 10.95, 6.1, 32.4, 2.7, 3.5),
    s(124, 11.0, 6.1, 34.4, 2.9, 3.6),
    s(128, 11.1, 6.1, 36.0, 3.1, 3.7),
    s(132, 11.5, 6.1, 37.8, 3.4, 3.8),
    s(136, 12.1, 6.1, 38.45, 3.7, 3.9),
    s(140, 12.4, 6.1, 38.5, 4, 4),
    s(150, 12.4, 6.2, 38.5, 4, 4),
    s(156, 12.4, 6.6, 38.5, 4, 4),
    s(162, 12.4, 9.6, 38.5, 4, 4),
    s(168, 12.4, 12.0, 38.5, 4, 4),
    s(176, 12.4, 13.0, 38.5, 4, 4),
    s(190, 12.4, 13.3, 38.5, 4, 4),
    s(204, 12.4, 13.6, 38.5, 4, 4),
    s(208.4, 12.35, 13.7, 38.45, 4, 4),
    s(210, 12.1, 13.95, 38.2, 4, 4),
  ];
}

/** Where the rings of the spine fall, as (share of the rings, mm back from the front): closest at the nose and over the engine cover. */
const RING_STOPS: [number, number][] = [
  [0, 2.4],
  [0.1, 14],
  [0.28, 60],
  [0.52, 112],
  [0.7, 140],
  [0.94, 204],
  [1, 210],
];

interface Section {
  x: number;
  a: number;
  b: number;
  centre: number;
  nt: number;
  nb: number;
}

/** The spine at any x, interpolated through its stations, and the height of its top at any point across it. */
function spineOf(version: RaceCarVersion) {
  const list = stations(version);
  const xs = list.map((station) => station.x);
  const at = (key: keyof Station) => monotone(xs, list.map((station) => station[key]));
  const half = at("a");
  const bottom = at("y0");
  const top = at("y1");
  const nTop = at("nt");
  const nBottom = at("nb");
  const section = (x: number): Section => {
    const yBottom = bottom(x);
    const yTop = top(x);
    return { x, a: half(x), b: (yTop - yBottom) / 2, centre: (yBottom + yTop) / 2, nt: nTop(x), nb: nBottom(x) };
  };
  const surface = (x: number, z: number) => {
    const sec = section(x);
    const t = Math.min(1, Math.abs(z) / sec.a);
    return sec.centre + sec.b * (1 - t ** sec.nt) ** (1 / sec.nt);
  };
  return { x0: xs[0]!, x1: xs[xs.length - 1]!, section, surface };
}

type Spine = ReturnType<typeof spineOf>;

/**
 * The spine as one smooth shell: sections lofted from the nose to the tail, a rounded tip, the flat
 * tail face with its chamfered hole, and the bore of the chamber. The livery maps u along the car
 * and v around it, starting and ending under the floor, so the seam is where nobody looks.
 */
function bodyShell(spine: Spine): { shell: THREE.BufferGeometry; bore: THREE.BufferGeometry } {
  const { x0, x1, section } = spine;
  const rings = 170;
  const around = 80;

  const ringX = (i: number) => {
    const t = i / rings;
    let k = 0;
    while (k < RING_STOPS.length - 2 && t > RING_STOPS[k + 1]![0]) k += 1;
    const [t0, d0] = RING_STOPS[k]!;
    const [t1, d1] = RING_STOPS[k + 1]!;
    return X(d0 + ((d1 - d0) * (t - t0)) / (t1 - t0));
  };
  const point = (sec: Section, angle: number, out: THREE.Vector3) => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const n = s >= 0 ? sec.nt : sec.nb;
    return out.set(sec.x, sec.centre + sec.b * signPow(s, 2 / n), sec.a * signPow(c, 2 / n));
  };
  // Angle from the floor, up the right-hand side (+z), over the top and down the left.
  const angleOf = (j: number) => -Math.PI / 2 + (2 * Math.PI * j) / around;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const p = new THREE.Vector3();
  const dx = new THREE.Vector3();
  const da = new THREE.Vector3();
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (let i = 0; i <= rings; i += 1) {
    const x = ringX(i);
    const h = 0.05;
    const here = section(x);
    const ahead = section(Math.min(x1, x + h));
    const behind = section(Math.max(x0, x - h));
    for (let j = 0; j <= around; j += 1) {
      const angle = angleOf(j);
      point(here, angle, p);
      // Normals from the surface itself, so the seam under the floor is as smooth as anywhere else.
      point(ahead, angle, tmpA);
      point(behind, angle, tmpB);
      dx.subVectors(tmpA, tmpB);
      point(here, angle + 0.002, tmpA);
      point(here, angle - 0.002, tmpB);
      da.subVectors(tmpA, tmpB);
      normal.crossVectors(dx, da).normalize();
      if (!Number.isFinite(normal.x)) normal.set(-1, 0, 0);
      positions.push(p.x, p.y, p.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(liveryU(x), j / around);
    }
  }
  const row = around + 1;
  for (let i = 0; i < rings; i += 1) {
    for (let j = 0; j < around; j += 1) {
      const a = i * row + j;
      const b = a + row;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  // The nose: a small rounded point rather than an open ring.
  const tipCentre = new THREE.Vector3(x0 - 0.9, section(x0).centre, 0);
  const tipIndex = positions.length / 3;
  positions.push(tipCentre.x, tipCentre.y, tipCentre.z);
  normals.push(-1, 0, 0);
  uvs.push(0, 0.5);
  for (let j = 0; j < around; j += 1) index.push(tipIndex, j, j + 1);

  // The tail: a flat face from the outside of the body to a chamfered hole.
  const { centreY, hole, depth } = RACE_CAR.chamber;
  const faceStart = positions.length / 3;
  const lastRing = rings * row;
  for (let j = 0; j <= around; j += 1) {
    const angle = angleOf(j);
    // The outer edge of the face repeats the last ring with a normal facing backwards.
    positions.push(positions[(lastRing + j) * 3]!, positions[(lastRing + j) * 3 + 1]!, positions[(lastRing + j) * 3 + 2]!);
    normals.push(1, 0, 0);
    uvs.push(1, j / around);
    // The chamfer starts a little outside the hole and leans into it.
    positions.push(x1, centreY + (hole + 0.9) * Math.sin(angle), (hole + 0.9) * Math.cos(angle));
    normals.push(1, 0, 0);
    uvs.push(1, j / around);
    positions.push(x1 - 0.8, centreY + hole * Math.sin(angle), hole * Math.cos(angle));
    normals.push(0.7, -0.7 * Math.sin(angle), -0.7 * Math.cos(angle));
    uvs.push(1, j / around);
  }
  for (let j = 0; j < around; j += 1) {
    const a = faceStart + j * 3;
    const b = faceStart + (j + 1) * 3;
    index.push(a, a + 1, b, b, a + 1, b + 1);
    index.push(a + 1, a + 2, b + 1, b + 1, a + 2, b + 2);
  }

  const shell = new THREE.BufferGeometry();
  shell.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  shell.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  shell.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  shell.setIndex(index);

  // The bore: the inside of the chamber, facing inwards, closed at the far end.
  const bore = new THREE.CylinderGeometry(hole, hole, depth, 48, 1, true);
  bore.scale(-1, 1, 1);
  const boreNormals = bore.getAttribute("normal");
  for (let i = 0; i < boreNormals.count; i += 1) boreNormals.setXYZ(i, -boreNormals.getX(i), -boreNormals.getY(i), -boreNormals.getZ(i));
  bore.rotateZ(Math.PI / 2);
  bore.translate(x1 - 0.8 - depth / 2, centreY, 0);
  const end = new THREE.CircleGeometry(hole, 48);
  end.rotateY(Math.PI / 2);
  end.translate(x1 - 0.8 - depth, centreY, 0);
  const boreGeometry = mergeGeometries([withUv(bore.toNonIndexed()), withUv(end.toNonIndexed())])!;
  return { shell, bore: mergeVertices(boreGeometry) };
}

/**
 * The sidepods' outlines, read off the plan and side drawings: how far out each reaches, its top
 * and its floor, back from the front of the car. The inner edge is buried in the monocoque.
 */
const POD = {
  from: 90.4,
  to: 158,
  inner: 6,
  nTop: 4,
  nBottom: 6,
  outer: monotone([90.4, 91, 92, 94, 96, 98, 100, 124, 128, 132, 136, 140, 144, 148, 152, 156, 158], [10.21, 13.17, 16.42, 18.72, 21.68, 22.44, 22.54, 22.54, 22.25, 21.73, 21.01, 20.15, 18.67, 16.95, 14.94, 13.07, 12.31]),
  top: monotone([90.4, 91.2, 92.5, 93.5, 100, 110, 120, 126, 130, 134, 138, 142, 146, 150, 154, 158], [17.0, 20.5, 22.6, 22.9, 22.75, 22.5, 22.1, 21.6, 21.0, 20.1, 19.2, 18.1, 16.9, 15.4, 13.9, 12.5]),
  floor: monotone([90.4, 150, 154, 158], [6.1, 6.1, 6.4, 7.0]),
};

/** A section of a sidepod at `d` mm back from the front: its centre and half-sizes across and up. */
function podSection(d: number) {
  const outer = POD.outer(d);
  const y0 = POD.floor(d);
  const y1 = POD.top(d);
  return { zc: (outer + POD.inner) / 2, w: (outer - POD.inner) / 2, cy: (y0 + y1) / 2, h: (y1 - y0) / 2 };
}

/** How far out the upper, outer shoulder of a sidepod is at a height, for laying a line along it. */
function podShoulder(d: number, y: number): number {
  const { zc, w, cy, h } = podSection(d);
  const s = Math.min(1, Math.max(0, (y - cy) / h)) ** (POD.nTop / 2);
  const c = Math.sqrt(Math.max(0, 1 - s * s));
  return zc + w * c ** (2 / POD.nTop);
}

/**
 * A sidepod: it starts at the flank of the monocoque ahead of the cockpit, sweeps out to full width
 * round a rounded front corner, keeps a flat top and floor alongside the cockpit, and tucks back
 * into the tail ahead of the rear wheel. Closed at both ends; mapped onto the livery's flank colour.
 */
function sidepod(side: 1 | -1): THREE.BufferGeometry {
  const rings = 52;
  const around = 40;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rings; i += 1) {
    const d = POD.from + ((POD.to - POD.from) * i) / rings;
    const { zc, w, cy, h } = podSection(d);
    for (let j = 0; j <= around; j += 1) {
      // Starting on the inside, where the seam is buried in the body.
      const angle = Math.PI + (2 * Math.PI * j) / around;
      const c = Math.cos(angle);
      const sn = Math.sin(angle);
      const n = sn >= 0 ? POD.nTop : POD.nBottom;
      positions.push(X(d), cy + h * signPow(sn, 2 / n), side * (zc + w * signPow(c, 2 / n)));
      uvs.push(liveryU(X(d)), side > 0 ? 0.25 + 0.17 * sn : 0.75 - 0.17 * sn);
    }
  }
  const row = around + 1;
  for (let i = 0; i < rings; i += 1) {
    for (let j = 0; j < around; j += 1) {
      const a = i * row + j;
      const b = a + row;
      if (side > 0) index.push(a, b, a + 1, b, b + 1, a + 1);
      else index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  // End caps: a fan from the middle of the first and last rings.
  for (const [ring, d, facing] of [
    [0, POD.from, -1],
    [rings, POD.to, 1],
  ] as const) {
    const { zc, cy } = podSection(d);
    const centre = positions.length / 3;
    positions.push(X(d), cy, side * zc);
    uvs.push(liveryU(X(d)), 0.3);
    const start = ring * row;
    for (let j = 0; j < around; j += 1) {
      const flip = facing * side < 0;
      index.push(...(flip ? [centre, start + j, start + j + 1] : [centre, start + j + 1, start + j]));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Every geometry that goes into one mesh needs the same attributes; give plain shapes a uv. */
function withUv(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!geometry.getAttribute("uv")) geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((geometry.getAttribute("position").count ?? 0) * 2), 2));
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
  return geometry;
}

/** Merge geometries that share a material, whatever their indexing. */
function combine(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = parts.map((part) => withUv(part.index ? part.toNonIndexed() : part));
  for (const part of flat) {
    for (const name of Object.keys(part.attributes)) if (name !== "position" && name !== "normal" && name !== "uv") part.deleteAttribute(name);
  }
  return mergeVertices(mergeGeometries(flat)!, 1e-4);
}

/** One mesh with a material per group, so a part with several finishes stays one part. */
function multi(name: string, pieces: { geometry: THREE.BufferGeometry; material: THREE.Material }[]): THREE.Mesh {
  const geometries = pieces.map((piece) => combine([piece.geometry]));
  const merged = mergeGeometries(geometries, true)!;
  const mesh = new THREE.Mesh(merged, pieces.map((piece) => piece.material));
  mesh.name = name;
  return mesh;
}

function single(name: string, geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(combine([geometry]), material);
  mesh.name = name;
  return mesh;
}

/** A lathe with its axis across the car, placed at a wheel's centre. */
function lathe(points: [number, number][], segments = 56): THREE.BufferGeometry {
  const geometry = new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

interface WheelPieces {
  rubber: THREE.BufferGeometry;
  rim: THREE.BufferGeometry;
  accent: THREE.BufferGeometry;
  chrome: THREE.BufferGeometry;
}

/**
 * A printed wheel finished like a racing tyre: a black tread with tight shoulders and a deep
 * sidewall, a stripe in the signal colour near the rim of the tyre, a dished graphite face and a
 * machined cap over the hub. `outward` is +1 when the face looks towards +z.
 */
function wheel(outward: 1 | -1): WheelPieces {
  const r = RACE_CAR.wheelRadius;
  const w = RACE_CAR.wheelWidth / 2;
  const s = outward;
  // Lathe profiles run in (radius, axial) with the face at +axial; mirrored for the other side,
  // which also turns them inside out, so the other side reverses the order to keep faces outward.
  const f = (points: [number, number][]) => {
    const placed = points.map(([radius, axial]) => [radius, axial * s] as [number, number]);
    return s === 1 ? placed : placed.reverse();
  };
  const tread = lathe(
    f([
      [r - 1.0, -w + 0.05],
      [r - 0.55, -w + 0.25],
      [r - 0.2, -w + 0.7],
      [r, -w + 1.4],
      [r, w - 1.4],
      [r - 0.2, w - 0.7],
      [r - 0.55, w - 0.25],
      [r - 1.0, w - 0.05],
    ]),
  );
  const sidewalls = combine([
    lathe(
      f([
        [r - 1.0, w - 0.05],
        [r - 5.0, w - 0.35],
      ]),
    ),
    lathe(
      f([
        [r - 5.0, -w + 0.35],
        [r - 1.0, -w + 0.05],
      ]),
    ),
  ]);
  const face = lathe(
    f([
      [r - 5.0, w - 0.35],
      [r - 5.5, w - 0.8],
      [r - 7.0, w - 1.5],
      [r - 9.2, w - 1.6],
      [r - 10.2, w - 1.2],
      [3.3, w - 0.92],
    ]),
  );
  const inner = lathe(
    f([
      [0.01, -w + 0.35],
      [r - 5.0, -w + 0.35],
    ]),
  );
  // The stripe sits a hair proud of the sidewall, like paint on the rubber.
  const stripe = lathe(
    f([
      [r - 1.15, w - 0.03],
      [r - 1.95, w - 0.09],
    ]),
  );
  // The cap is the outermost point of the wheel, so it finishes flush with the width.
  const cap = lathe(
    f([
      [3.3, w - 0.93],
      [2.9, w - 0.5],
      [2.0, w - 0.12],
      [0.01, w],
    ]),
  );
  return { rubber: combine([tread, sidewalls]), rim: combine([face, inner]), accent: stripe, chrome: cap };
}

/** NACA four-digit section, cosine-spaced, closed trailing edge; returns an outline from the trailing edge round the upper surface and back. */
function airfoil(camber: number, position: number, thickness: number, points = 18): [number, number][] {
  const upper: [number, number][] = [];
  const lower: [number, number][] = [];
  for (let i = 0; i <= points; i += 1) {
    const x = 0.5 * (1 - Math.cos((Math.PI * i) / points));
    const yt = 5 * thickness * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = x < position ? (camber / position ** 2) * (2 * position * x - x * x) : (camber / (1 - position) ** 2) * (1 - 2 * position + 2 * position * x - x * x);
    const slope = x < position ? ((2 * camber) / position ** 2) * (position - x) : ((2 * camber) / (1 - position) ** 2) * (position - x);
    const theta = Math.atan(slope);
    upper.push([x - yt * Math.sin(theta), yc + yt * Math.cos(theta)]);
    lower.push([x + yt * Math.sin(theta), yc - yt * Math.cos(theta)]);
  }
  return [...upper.reverse(), ...lower.slice(1)];
}

interface WingSpec {
  /** Where the wing starts and ends across the car, z0 below z1. */
  z0: number;
  z1: number;
  chord: (z: number) => number;
  /** Leading edge position along the car. */
  lead: (z: number) => number;
  /** Height of the chord line's leading edge. */
  height: (z: number) => number;
  /** Pitch in degrees; positive raises the trailing edge. */
  pitch: (z: number) => number;
  camber: number;
  thickness: number;
}

/** A wing lofted across the span from airfoil sections, with its tips closed. */
function wing(spec: WingSpec, stations = 24): THREE.BufferGeometry {
  // Inverted camber: the car wants the air to push the wing down, not lift it.
  const outline = airfoil(spec.camber, 0.4, spec.thickness).map(([x, y]) => [x, -y] as [number, number]);
  const ring = outline.length;
  // Distance round the section, so the carbon weave runs at a true size across the wing.
  const around: number[] = [0];
  for (let j = 1; j < ring; j += 1) around.push(around[j - 1]! + Math.hypot(outline[j]![0] - outline[j - 1]![0], outline[j]![1] - outline[j - 1]![1]));
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= stations; i += 1) {
    const z = spec.z0 + ((spec.z1 - spec.z0) * i) / stations;
    const chord = spec.chord(z);
    const pitch = THREE.MathUtils.degToRad(spec.pitch(z));
    const cos = Math.cos(pitch);
    const sin = Math.sin(pitch);
    outline.forEach(([u, v], j) => {
      const px = u * chord;
      const py = v * chord;
      positions.push(spec.lead(z) + px * cos - py * sin, spec.height(z) + px * sin + py * cos, z);
      uvs.push(around[j]! * chord, z);
    });
  }
  for (let i = 0; i < stations; i += 1) {
    for (let j = 0; j < ring - 1; j += 1) {
      const a = i * ring + j;
      const b = a + ring;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  // Tip caps: a fan from each tip section's centre.
  for (const end of [0, stations]) {
    const start = end * ring;
    let cx = 0;
    let cy = 0;
    for (let j = 0; j < ring; j += 1) {
      cx += positions[(start + j) * 3]!;
      cy += positions[(start + j) * 3 + 1]!;
    }
    const centre = positions.length / 3;
    positions.push(cx / ring, cy / ring, positions[start * 3 + 2]!);
    uvs.push(0, 0);
    for (let j = 0; j < ring - 1; j += 1) index.push(...(end === 0 ? [centre, start + j, start + j + 1] : [centre, start + j + 1, start + j]));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** A thin plate with rounded corners in the x–y plane, bevelled so it catches a highlight. */
function plate(outline: [number, number][], thickness: number, z: number, radius = 2.2): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const n = outline.length;
  for (let i = 0; i < n; i += 1) {
    const prev = outline[(i + n - 1) % n]!;
    const here = outline[i]!;
    const next = outline[(i + 1) % n]!;
    const into = new THREE.Vector2(here[0] - prev[0], here[1] - prev[1]);
    const out = new THREE.Vector2(next[0] - here[0], next[1] - here[1]);
    const r = Math.min(radius, into.length() / 2, out.length() / 2);
    const a = new THREE.Vector2(here[0], here[1]).addScaledVector(into.normalize(), -r);
    const b = new THREE.Vector2(here[0], here[1]).addScaledVector(out.normalize(), r);
    if (i === 0) shape.moveTo(a.x, a.y);
    else shape.lineTo(a.x, a.y);
    shape.quadraticCurveTo(here[0], here[1], b.x, b.y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.22, bevelSegments: 2, curveSegments: 6 });
  geometry.translate(0, 0, z - thickness / 2);
  return geometry;
}

/** How far a plate's bevel stands off each face, on top of half its thickness. */
const BEVEL = 0.22;

function tube(points: [number, number, number][], radius: number, segments = 64, radial = 12): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    "centripetal",
  );
  return new THREE.TubeGeometry(curve, segments, radius, radial, false);
}

/** Round caps for a tube's open ends, so the halo's feet do not show as hollow pipes. */
function sphereAt(x: number, y: number, z: number, radius: number): THREE.BufferGeometry {
  const sphere = new THREE.SphereGeometry(radius, 16, 12);
  sphere.translate(x, y, z);
  return sphere;
}

/**
 * A blade swept along a curve: `width` across, held level and square to the curve, `thickness` at
 * right angles to that, with rounded edges and closed ends. The swan necks that carry the rear wing.
 */
function blade(points: [number, number, number][], width: number, thickness: number, segments = 64, around = 20): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    "centripetal",
  );
  const positions: number[] = [];
  const index: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const across = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const centres: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    across.crossVectors(up, tangent).normalize();
    normal.crossVectors(tangent, across).normalize();
    centres.push(point);
    for (let j = 0; j <= around; j += 1) {
      const angle = (2 * Math.PI * j) / around;
      const c = (signPow(Math.cos(angle), 0.5) * width) / 2;
      const s = (signPow(Math.sin(angle), 0.5) * thickness) / 2;
      positions.push(point.x + across.x * c + normal.x * s, point.y + across.y * c + normal.y * s, point.z + across.z * c + normal.z * s);
    }
  }
  const row = around + 1;
  for (let i = 0; i < segments; i += 1) {
    for (let j = 0; j < around; j += 1) {
      const a = i * row + j;
      const b = a + row;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  for (const [ring, facing] of [
    [0, -1],
    [segments, 1],
  ] as const) {
    const centre = positions.length / 3;
    const point = centres[ring]!;
    positions.push(point.x, point.y, point.z);
    const start = ring * row;
    for (let j = 0; j < around; j += 1) index.push(...(facing < 0 ? [centre, start + j + 1, start + j] : [centre, start + j, start + j + 1]));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

type Vec = [number, number, number];

export interface DecalSpec {
  key: DecalKey;
  /** Centre, in the model's axes. */
  position: Vec;
  /** The way the artwork reads and its up; it is projected along their cross product. */
  right: Vec;
  up: Vec;
  /** Width, height, and how deep the projector reaches. */
  size: Vec;
}

/** A decal on both sides of the car, reading nose to tail from each, leaning `lean` radians towards the sky. */
function pair(key: DecalKey, x: number, y: number, z: number, width: number, height: number, depth: number, lean = 0): DecalSpec[] {
  return ([1, -1] as const).map((side) => ({
    key,
    position: [X(x), y, side * z],
    right: [side, 0, 0],
    up: [0, Math.cos(lean), -side * Math.sin(lean)],
    size: [width, height, depth],
  }));
}

/**
 * Where the decals go on the bodywork, from the drawings. SubOne is the only name on the car: on
 * each sidepod with the mark, along each sidepod top, and on the engine cover over an orange line
 * behind the number roundel. The nose carries the number in a black panel that reads from the
 * front, with the mark ahead of it.
 */
export const DECALS: DecalSpec[] = [
  ...pair("roundel", 131, 30.2, 10.9, 10.6, 10.6, 8, 0.24),
  ...pair("wordmarkLine", 163, 31.6, 12.4, 25.5, 5.0, 6),
  ...pair("markWordmark", 119.4, 13.9, 23.2, 34.8, 6.0, 8),
  ...pair("stripe", 189.25, 21.9, 12.4, 7.5, 0.9, 4),
  { key: "wordmark", position: [X(115.5), 22.6, 16], right: [1, 0, 0], up: [0, 0, -1], size: [17, 3.33, 6] },
  { key: "wordmark", position: [X(115.5), 22.6, -16], right: [-1, 0, 0], up: [0, 0, 1], size: [17, 3.33, 6] },
  { key: "noseNumber", position: [X(34.65), 21.6, 0], right: [0, 0, 1], up: [1, 0, 0], size: [8.6, 10.4, 6] },
  { key: "noseMark", position: [X(20.1), 19.4, 0], right: [0, 0, 1], up: [1, 0, 0], size: [3.4, 3.4, 5] },
];

/** The orientation that puts a decal's artwork along `right` and `up`. */
function orientation(right: Vec, up: Vec): THREE.Euler {
  const u = new THREE.Vector3(...right).normalize();
  const v = new THREE.Vector3(...up).normalize();
  const n = new THREE.Vector3().crossVectors(u, v).normalize();
  return new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, v, n));
}

/**
 * Decals projected onto a surface, lifted a hair off it so they never flicker through the paint,
 * with their texture coordinates moved onto the atlas region each one uses.
 */
function decalGeometry(surface: THREE.BufferGeometry, specs: DecalSpec[], regions: DecalRegions): THREE.BufferGeometry | null {
  const target = new THREE.Mesh(surface);
  target.updateMatrixWorld(true);
  const pieces: THREE.BufferGeometry[] = [];
  for (const spec of specs) {
    const decal = new DecalGeometry(target, new THREE.Vector3(...spec.position), orientation(spec.right, spec.up), new THREE.Vector3(...spec.size));
    const position = decal.getAttribute("position");
    const normal = decal.getAttribute("normal");
    const uv = decal.getAttribute("uv");
    if (!position || position.count === 0) continue;
    const [u0, v0, u1, v1] = regions[spec.key];
    for (let i = 0; i < position.count; i += 1) {
      position.setXYZ(i, position.getX(i) + normal.getX(i) * 0.06, position.getY(i) + normal.getY(i) * 0.06, position.getZ(i) + normal.getZ(i) * 0.06);
      uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
    pieces.push(decal);
  }
  return pieces.length > 0 ? combine(pieces) : null;
}

/** A flat decal on the outside of a plate at z, reading nose to tail from whichever side it faces. */
function flatDecal(region: [number, number, number, number], centre: [number, number], size: [number, number], z: number): THREE.BufferGeometry {
  const [u0, v0, u1, v1] = region;
  const [cx, cy] = centre;
  const [w, h] = size;
  const side = Math.sign(z);
  const geometry = new THREE.PlaneGeometry(w, h);
  // A plane faces +z; the left side's copy turns round, which also mirrors it to read correctly.
  if (side < 0) geometry.rotateY(Math.PI);
  geometry.translate(cx, cy, z);
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  return geometry;
}

/** Where on the livery the plain cobalt is: the flank alongside the cockpit. */
const COBALT: [number, number] = [liveryU(X(100)), 0.36];

/** Paint on a part that is not the shell: one point of the livery, the cobalt unless told otherwise. */
function paintUv(geometry: THREE.BufferGeometry, [u, v]: [number, number] = COBALT): THREE.BufferGeometry {
  const position = geometry.getAttribute("position");
  const uvs = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return geometry;
}

/** The pinstripe along each sidepod's shoulder, as a fine line of paint standing a hair proud. */
function podStripe(side: 1 | -1): THREE.BufferGeometry {
  const path: [number, number][] = [
    [96, 21.4],
    [100, 21.45],
    [104, 21.4],
    [110, 21.25],
    [116, 21.0],
    [120, 20.8],
    [124, 20.55],
    [128, 20.0],
    [132, 19.1],
    [136, 18.4],
    [140, 17.2],
    [144, 16.3],
    [147.6, 15.4],
  ];
  return tube(
    path.map(([d, y]) => [X(d), y, side * (podShoulder(d, y) + 0.08)]),
    0.3,
    72,
    8,
  );
}

/**
 * The cockpit opening round the helmet: a matt black ellipse laid a hair over the top of the spine,
 * as the drawings show it from above, so it reads as a hole rather than as black paint.
 */
function cockpitOpening(spine: Spine): THREE.BufferGeometry {
  const cx = X(109.8);
  const rx = 9.4;
  const rz = 7.9;
  const rings = 6;
  const around = 64;
  const positions: number[] = [cx, spine.surface(cx, 0) + 0.08, 0];
  const index: number[] = [];
  for (let k = 1; k <= rings; k += 1) {
    const r = k / rings;
    for (let j = 0; j < around; j += 1) {
      const angle = (2 * Math.PI * j) / around;
      const x = cx + rx * r * Math.cos(angle);
      const z = rz * r * Math.sin(angle);
      positions.push(x, spine.surface(x, z) + 0.08, z);
    }
  }
  const at = (k: number, j: number) => 1 + (k - 1) * around + (j % around);
  for (let j = 0; j < around; j += 1) index.push(0, at(1, j + 1), at(1, j));
  for (let k = 1; k < rings; k += 1) {
    for (let j = 0; j < around; j += 1) index.push(at(k, j), at(k, j + 1), at(k + 1, j), at(k, j + 1), at(k + 1, j + 1), at(k + 1, j));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const FRONT_PLATE_Z = RACE_CAR.frontWingSpan / 2 - 0.5 - BEVEL;
const REAR_PLATE_Z = RACE_CAR.rearWingSpan / 2 - 0.5 - BEVEL;
const TRACK_INNER = RACE_CAR.width / 2 - RACE_CAR.wheelWidth;

/**
 * The whole car as named parts, the way a team's own CAD export arrives: bodywork, both wings,
 * four wheels, both axles, the halo, the helmet, the cartridge and the tether guides. v3 was
 * exported before the cartridge was modelled, which is the one part it is short of.
 */
export function buildRaceCar(version: RaceCarVersion, materials: RaceCarMaterials, regions?: DecalRegions): THREE.Group {
  const car = new THREE.Group();
  car.name = `Car_${version}`;
  const spine = spineOf(version);
  const { shell, bore } = bodyShell(spine);
  const { frontAxleX, rearAxleX, wheelRadius } = RACE_CAR;
  const decals = regions && materials.decals ? materials.decals : null;

  // The bodywork: the spine and both sidepods, an intake at the front corner of each pod, the
  // orange line along each pod's shoulder, and the wishbones out to the wheels.
  const paintwork = combine([shell, sidepod(1), sidepod(-1)]);
  const intakes = ([1, -1] as const).map((side) => {
    const intake = new RoundedBoxGeometry(2.7, 10, 5.4, 3, 0.9);
    intake.translate(X(93.45), 15.7, side * 18.9);
    return intake;
  });
  const strut = (from: Vec, to: Vec) => tube([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], to], 0.65, 8);
  const wishbones = ([1, -1] as const).flatMap((side) => [
    strut([X(35.5), 15.4, side * 6.4], [X(38), 14.6, side * 18]),
    strut([X(40.7), 15.4, side * 6.4], [X(38), 14.6, side * 18]),
    strut([X(162.3), 15.4, side * 12], [X(166), 14.6, side * 18]),
    strut([X(169.7), 15.4, side * 12], [X(166), 14.6, side * 18]),
  ]);
  const bodyPieces: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [
    { geometry: paintwork, material: materials.paint },
    { geometry: combine([bore, ...intakes, cockpitOpening(spine)]), material: materials.bore },
    { geometry: combine([podStripe(1), podStripe(-1)]), material: materials.accent },
    { geometry: combine(wishbones), material: materials.carbon },
  ];
  const bodyDecals = decals ? decalGeometry(paintwork, DECALS, regions!) : null;
  if (bodyDecals) bodyPieces.push({ geometry: bodyDecals, material: decals! });
  car.add(multi("Body", bodyPieces));

  // Front wing: a carbon main plane in a gull that rises to meet the nose, a cobalt flap on each
  // side swept back over its trailing edge, high at the nose and down to the top of the endplate,
  // and endplates that turn the air round the front wheels. v4 runs the main plane two degrees
  // steeper than v3.
  const frontPitch = version === "v4" ? 5 : 3;
  const frontInner = FRONT_PLATE_Z - 0.5 - BEVEL;
  const across = (z: number) => (z / frontInner) ** 2;
  const mainPlane = wing({
    z0: -frontInner,
    z1: frontInner,
    chord: (z) => 16.5 - 2.5 * across(z),
    lead: (z) => X(1.1) + 0.4 * across(z),
    height: (z) => 3.1 + 5.2 * (1 - across(z)) ** 1.5,
    pitch: (z) => frontPitch + 1.5 * across(z),
    camber: 0.04,
    thickness: 0.1,
  });
  const root = 5.0;
  const out = (z: number) => (Math.abs(z) - root) / (frontInner - root);
  const flaps = ([1, -1] as const).map((side) =>
    paintUv(
      wing({
        z0: side > 0 ? root : -frontInner,
        z1: side > 0 ? frontInner : -root,
        chord: (z) => 7.2 - 1.4 * out(z),
        lead: (z) => X(18.2 - 3.5 * out(z)),
        height: (z) => 12.5 - 3.0 * out(z),
        pitch: () => 30,
        camber: 0.08,
        thickness: 0.1,
      }),
    ),
  );
  const frontOutline: [number, number][] = [
    [0.25, 2.25],
    [23.35, 2.25],
    [23.35, 7.8],
    [22.4, 9.6],
    [20.9, 11.3],
    [19.0, 12.55],
    [17.4, 12.85],
    [15.0, 12.2],
    [12.0, 10.2],
    [9.0, 7.5],
    [6.6, 5.3],
    [4.5, 4.75],
    [1.4, 5.6],
    [0.25, 5.45],
  ];
  const frontPlates = ([1, -1] as const).map((side) =>
    paintUv(
      plate(
        frontOutline.map(([x, y]) => [X(x), y]),
        1.0,
        side * FRONT_PLATE_Z,
        1.2,
      ),
    ),
  );
  const frontPieces: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [
    { geometry: mainPlane, material: materials.carbon },
    { geometry: combine([...flaps, ...frontPlates]), material: materials.paint },
  ];
  if (decals) {
    const outside = FRONT_PLATE_Z + 0.5 + BEVEL + 0.06;
    const centre: [number, number] = [X(12.8), 4.6];
    frontPieces.push({ geometry: combine([flatDecal(regions!.wordmark, centre, [9.6, 1.88], outside), flatDecal(regions!.wordmark, centre, [9.6, 1.88], -outside)]), material: decals });
  }
  car.add(multi("FrontWing", frontPieces));

  // Rear wing: a thick top plane between tall endplates with a chamfered top corner, carried on a
  // swan-neck blade from each shoulder of the engine cover and on a centre fin, with a carbon beam
  // wing low between the endplates. v3's endplates were a millimetre shorter.
  const endplateTop = version === "v4" ? 57.78 : 56.78;
  const rearInner = REAR_PLATE_Z - 0.5 - BEVEL;
  const rearPlates = ([1, -1] as const).map((side) =>
    paintUv(
      plate(
        [
          [X(191.9), 19.3],
          [X(208.7), 19.3],
          [X(208.7), endplateTop],
          [X(197.2), endplateTop],
          [X(189.3), endplateTop - 10.7],
          [X(189.3), 31.3],
        ],
        1.0,
        side * REAR_PLATE_Z,
        1.1,
      ),
    ),
  );
  const topPlane = wing({ z0: -rearInner, z1: rearInner, chord: () => 12, lead: () => X(196.6), height: () => 54.5, pitch: () => 7, camber: 0.05, thickness: 0.24 });
  const neck: Vec[] = [
    [148.8, 35.8, 9.4],
    [151.5, 38.0, 10.4],
    [154, 39.9, 11.4],
    [157, 42.4, 13.2],
    [160, 45.1, 15.1],
    [164, 48.1, 17.0],
    [168, 50.5, 18.35],
    [172, 52.2, 19.1],
    [176, 53.4, 19.45],
    [182, 54.5, 19.55],
    [188, 54.9, 19.55],
    [193, 55.1, 19.4],
    [198, 55.1, 18.6],
    [202, 55.0, 16.5],
    [205, 54.9, 13.5],
    [206.5, 54.8, 10.5],
  ];
  const necks = ([1, -1] as const).map((side) =>
    blade(
      neck.map(([x, y, z]) => [X(x), y, side * z]),
      6.4,
      3.0,
    ),
  );
  const fin = plate(
    [
      [X(150), 36.5],
      [X(156), 39.3],
      [X(190), 51.9],
      [X(196.8), 54.2],
      [X(208.4), 54.8],
      [X(208.4), 36.5],
    ],
    1.0,
    0,
    1.0,
  );
  const beam = wing({ z0: -rearInner, z1: rearInner, chord: () => 11, lead: () => X(197.2), height: () => 30.3, pitch: () => 6, camber: 0.05, thickness: 0.12 });
  const rearPieces: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [
    { geometry: combine([...rearPlates, paintUv(topPlane), ...necks.map((geometry) => paintUv(geometry)), paintUv(fin)]), material: materials.paint },
    { geometry: beam, material: materials.carbon },
  ];
  if (decals) {
    const outside = REAR_PLATE_Z + 0.5 + BEVEL + 0.06;
    const mark: [number, number] = [X(200.4), 50.4];
    const stripe: [number, number] = [X(200.0), 21.9];
    const plates = [outside, -outside].flatMap((z) => [flatDecal(regions!.markWordmark, mark, [13.2, 2.28], z), flatDecal(regions!.stripe, stripe, [17.4, 0.9], z)]);
    const top = decalGeometry(topPlane, [{ key: "wordmark", position: [X(202.6), 56.5, 0], right: [0, 0, -1], up: [-1, 0, 0], size: [20, 3.92, 6] }], regions!);
    rearPieces.push({ geometry: combine(top ? [...plates, top] : plates), material: decals });
  }
  car.add(multi("RearWing", rearPieces));

  // Wheels: 28 mm and 15 wide all round, the outer faces 65 mm apart.
  const wheels: [string, number, 1 | -1][] = [
    ["Wheel_Front_Left", frontAxleX, 1],
    ["Wheel_Front_Right", frontAxleX, -1],
    ["Wheel_Rear_Left", rearAxleX, 1],
    ["Wheel_Rear_Right", rearAxleX, -1],
  ];
  for (const [name, x, side] of wheels) {
    const z = side * (TRACK_INNER + RACE_CAR.wheelWidth / 2);
    const pieces = wheel(side);
    for (const geometry of Object.values(pieces)) geometry.translate(x, wheelRadius, z);
    car.add(
      multi(name, [
        { geometry: pieces.rubber, material: materials.rubber },
        { geometry: pieces.rim, material: materials.rim },
        { geometry: pieces.accent, material: materials.accent },
        { geometry: pieces.chrome, material: materials.chrome },
      ]),
    );
  }

  // Axles and the bearings they run in, between the wheels' inner faces: inside the car, shown by
  // the inside view.
  const axle = (x: number) => {
    const rod = new THREE.CylinderGeometry(1.5, 1.5, TRACK_INNER * 2 + 0.7, 20);
    rod.rotateX(Math.PI / 2);
    rod.translate(x, wheelRadius, 0);
    const ends = ([1, -1] as const).map((side) => {
      const bearing = new THREE.CylinderGeometry(1, 1, 4, 32);
      bearing.rotateX(Math.PI / 2);
      bearing.scale(3.58, 3.79, 1);
      bearing.translate(x, wheelRadius, side * (TRACK_INNER + 0.35 - 2));
      return bearing;
    });
    return combine([rod, ...ends]);
  };
  car.add(single("Axle_Front", axle(frontAxleX), materials.steel));
  car.add(single("Axle_Rear", axle(rearAxleX), materials.steel));

  // The halo: a pillar in front of the helmet and a hoop round it, open at the back where its
  // ends come down onto the engine cover.
  const hoopPoints: Vec[] = [
    [X(121.8), 32.8, -4.4],
    [X(120.8), 34.0, -4.6],
  ];
  for (let degrees = -150; degrees <= 150; degrees += 15) {
    const t = THREE.MathUtils.degToRad(degrees);
    hoopPoints.push([X(110 - 11.7 * Math.cos(t)), 38.05 - (2.9 * (1 - Math.cos(t))) / 1.866, 9.47 * Math.sin(t)]);
  }
  hoopPoints.push([X(120.8), 34.0, 4.6], [X(121.8), 32.8, 4.4]);
  const hoop = tube(hoopPoints, 1.0, 96, 10);
  const pillar = tube(
    [
      [X(98.9), 28.0, 0],
      [X(98.6), 33.2, 0],
      [X(98.3), 38.05, 0],
    ],
    1.25,
    16,
  );
  car.add(single("Halo", combine([hoop, pillar, sphereAt(X(98.3), 38.05, 0, 1.0)]), materials.carbon));

  // The helmet the rules ask for, half out of the cockpit: visor forward and a cobalt stripe over the crown.
  const shape = (geometry: THREE.BufferGeometry) => {
    geometry.translate(X(110), 30.1, 0);
    return geometry;
  };
  const helmet = shape(new THREE.SphereGeometry(5.6, 40, 24));
  const visor = shape(new THREE.SphereGeometry(5.68, 32, 8, -0.8, 1.6, 1.05, 0.4));
  const stripe = combine([shape(new THREE.SphereGeometry(5.64, 6, 24, -0.14, 0.28, 0, 1.45)), shape(new THREE.SphereGeometry(5.64, 6, 24, Math.PI - 0.14, 0.28, 0, 1.6))]);
  car.add(
    multi("Helmet", [
      { geometry: helmet, material: materials.helmet },
      { geometry: visor, material: materials.visor },
      { geometry: paintUv(stripe), material: materials.paint },
    ]),
  );

  // The gas cartridge, seated well down the chamber, so from behind the hole still reads dark.
  if (version === "v4") {
    const { centreY } = RACE_CAR.chamber;
    const length = 42;
    const canister = lathe(
      [
        [0.01, 0],
        [5.2, 0.8],
        [8.2, 3.2],
        [9.1, 7],
        [9.1, length - 11],
        [7.4, length - 7],
        [4, length - 4.6],
        [3.7, length - 1.4],
        [2.3, length - 0.6],
        [0.01, length - 0.6],
      ],
      48,
    );
    // The lathe was laid across the car; stand it back up along the chamber, neck to the rear.
    canister.rotateX(-Math.PI / 2);
    canister.rotateZ(-Math.PI / 2);
    canister.translate(BODY_SPAN.x1 - 0.8 - length - 5.7, centreY, 0);
    car.add(single("Canister", canister, materials.canister));
  }

  // Tether guides: an eye on a carbon pylon under the nose and another under the tail, low enough
  // for the line along the track.
  const eye = (x: number, y: number) => {
    const ring = new THREE.TorusGeometry(1.75, 0.35, 10, 32);
    ring.rotateY(Math.PI / 2);
    ring.translate(x, y, 0);
    return ring;
  };
  const pylon = (from: number, to: number, top: number, bottom: number) =>
    plate(
      [
        [X(from), top],
        [X(to), top],
        [X(to - 0.9), bottom],
        [X(from + 1.0), bottom],
      ],
      1.0,
      0,
      0.8,
    );
  car.add(
    multi("TetherGuide_Front", [
      { geometry: pylon(26.75, 32.65, 7.75, 4.4), material: materials.carbon },
      { geometry: eye(X(29.7), 2.3), material: materials.steel },
    ]),
  );
  car.add(
    multi("TetherGuide_Rear", [
      { geometry: pylon(189.4, 195.0, 13.6, 4.6), material: materials.carbon },
      { geometry: eye(X(192.25), 3.0), material: materials.steel },
    ]),
  );

  for (const child of car.children) {
    child.castShadow = true;
    child.receiveShadow = true;
  }
  return car;
}

/** Plain materials for building the car where there is no canvas: tests, and a first frame. */
export function plainRaceCarMaterials(): RaceCarMaterials {
  const m = (name: string, color: number, metalness = 0.1, roughness = 0.5) => {
    const material = new THREE.MeshStandardMaterial({ color, metalness, roughness });
    material.name = name;
    return material;
  };
  return {
    paint: m("paint", 0x1c37ee, 0.3, 0.35),
    carbon: m("carbon", 0x151515, 0.2, 0.45),
    rubber: m("rubber", 0x141518, 0, 0.75),
    rim: m("rim", 0x23262d, 0.4, 0.35),
    accent: m("accent", 0xff5a1f, 0.1, 0.4),
    chrome: m("chrome", 0xc9cdd3, 1, 0.25),
    steel: m("steel", 0xb9bec6, 1, 0.3),
    helmet: m("helmet", 0xf4f4f2, 0.1, 0.3),
    visor: m("visor", 0x0c0d12, 0.6, 0.08),
    canister: m("canister", 0xc9a45c, 1, 0.32),
    bore: m("bore", 0x0b0c0f, 0, 0.9),
  };
}
