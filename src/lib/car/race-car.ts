import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BODY_SPAN, liveryU, RACE_CAR } from "@/lib/car/race-dims";

/**
 * The sample team's car, modelled to the proportions of the class rather than as a small copy of a
 * full-size race car: a needle of a body running back into the round chamber that holds the gas
 * cartridge, big wheels standing clear of it on bare axles, blade-thin wings with endplates, and
 * the helmet and halo the rules ask for. Millimetres throughout; x runs from the nose (−) to the
 * tail (+), y up from the track, z across the car.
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
  /** Small details in the signal colour: the stripe on each tyre, the one over the helmet. */
  accent: THREE.Material;
  /** The machined cap over each hub. */
  chrome: THREE.Material;
  steel: THREE.Material;
  helmet: THREE.Material;
  visor: THREE.Material;
  /** The gas cartridge inside the chamber. */
  canister: THREE.Material;
  /** The inside of the chamber, seen through the hole at the back. */
  bore: THREE.Material;
  /** The decal atlas, when there is one. */
  decals?: THREE.Material;
}

/** Where each decal sits on the atlas texture, as [u0, v0, u1, v1]. */
export type DecalRegions = Record<DecalKey, [number, number, number, number]>;
export type DecalKey = "number" | "team" | "sponsorPod" | "sponsorNose" | "mark";

export { BODY_SPAN, liveryU, RACE_CAR } from "@/lib/car/race-dims";

interface Station {
  x: number;
  /** Full width across z. */
  w: number;
  /** Bottom and top of the section. */
  y0: number;
  y1: number;
  /** Superellipse exponents above and below the section's middle: 2 is round, higher is squarer. */
  nt: number;
  nb: number;
}

function stations(version: RaceCarVersion): Station[] {
  // The v3 nose came to a finer point; v4 put a 3 mm fillet on it after two broke on the rig.
  const tip = version === "v4" ? { w: 2.4, y0: 7.6, y1: 10.4 } : { w: 1.3, y0: 8.0, y1: 9.8 };
  const s = (x: number, w: number, y0: number, y1: number, nt = 2.35, nb = 2.9): Station => ({ x, w, y0, y1, nt, nb });
  return [
    s(BODY_SPAN.x0, tip.w, tip.y0, tip.y1, 2, 2),
    s(-100.6, version === "v4" ? 5.8 : 4.6, 6.3, 11.7, 2.1, 2.4),
    s(-95, 8.4, 5.3, 13.3),
    s(-86, 10.4, 4.8, 14.9),
    s(-76, 12.2, 5.2, 16.6),
    s(-68, 15.2, 6.4, 19.4),
    s(-64, 16.6, 7.0, 20.2),
    s(-59, 14.6, 7.6, 20.0),
    s(-50, 11.2, 8.4, 19.6),
    s(-38, 9.8, 9.0, 20.0),
    s(-26, 9.6, 9.4, 20.9),
    s(-14, 10.6, 9.8, 23.0),
    s(-4, 12.4, 10.4, 25.3, 2.3, 2.7),
    s(6, 14.6, 11.4, 27.5, 2.25, 2.5),
    s(16, 17.6, 12.8, 31.1, 2.15, 2.3),
    s(26, 21.4, 14.8, 36.3, 2.08, 2.15),
    s(34, 24.3, 16.6, 40.7, 2.02, 2.04),
    s(41, 25.5, 17.25, 42.75, 2, 2),
    s(97, 25.5, 17.25, 42.75, 2, 2),
    s(102.5, 25.1, 17.55, 42.45, 2, 2),
    s(BODY_SPAN.x1, 24.4, 17.95, 42.05, 2, 2),
  ];
}

/** Monotone cubic interpolation (Fritsch–Carlson): smooth through every station, never overshooting. */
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

/**
 * The bodywork as one smooth shell: sections lofted from the nose to the back of the chamber, a
 * rounded tip, the flat face at the back with its chamfered hole, and the bore of the chamber.
 * The livery maps u along the car and v around it, starting and ending under the floor, so the
 * seam is where nobody looks.
 */
function bodyShell(version: RaceCarVersion): { shell: THREE.BufferGeometry; bore: THREE.BufferGeometry } {
  const list = stations(version);
  const xs = list.map((station) => station.x);
  const at = (key: keyof Station) => monotone(xs, list.map((station) => station[key]));
  const width = at("w");
  const bottom = at("y0");
  const top = at("y1");
  const nTop = at("nt");
  const nBottom = at("nb");
  const x0 = xs[0]!;
  const x1 = xs[xs.length - 1]!;
  const rings = 170;
  const around = 80;

  // More rings where the shape changes fastest: at the nose and into the chamber.
  const ringX = (i: number) => {
    const t = i / rings;
    const eased = t < 0.5 ? 0.5 * (1 - Math.cos(Math.PI * t)) : t;
    return x0 + (x1 - x0) * (0.35 * eased + 0.65 * t);
  };
  interface Section {
    x: number;
    a: number;
    b: number;
    centre: number;
    nt: number;
    nb: number;
  }
  const section = (x: number): Section => {
    const yBottom = bottom(x);
    const yTop = top(x);
    return { x, a: width(x) / 2, b: (yTop - yBottom) / 2, centre: (yBottom + yTop) / 2, nt: nTop(x), nb: nBottom(x) };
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
  const tipCentre = new THREE.Vector3(x0 - 0.9, (bottom(x0) + top(x0)) / 2, 0);
  const tipIndex = positions.length / 3;
  positions.push(tipCentre.x, tipCentre.y, tipCentre.z);
  normals.push(-1, 0, 0);
  uvs.push(0, 0.5);
  for (let j = 0; j < around; j += 1) index.push(tipIndex, j, j + 1);

  // The back: a flat face from the outside of the chamber to a chamfered hole.
  const { centreY, hole } = RACE_CAR.chamber;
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
  const bore = new THREE.CylinderGeometry(hole, hole, RACE_CAR.chamber.depth, 48, 1, true);
  bore.scale(-1, 1, 1);
  const boreNormals = bore.getAttribute("normal");
  for (let i = 0; i < boreNormals.count; i += 1) boreNormals.setXYZ(i, -boreNormals.getX(i), -boreNormals.getY(i), -boreNormals.getZ(i));
  bore.rotateZ(Math.PI / 2);
  bore.translate(x1 - 0.8 - RACE_CAR.chamber.depth / 2, centreY, 0);
  const end = new THREE.CircleGeometry(hole, 48);
  end.rotateY(Math.PI / 2);
  end.translate(x1 - 0.8 - RACE_CAR.chamber.depth, centreY, 0);
  const boreGeometry = mergeGeometries([withUv(bore.toNonIndexed()), withUv(end.toNonIndexed())])!;
  return { shell, bore: mergeVertices(boreGeometry) };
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
function lathe(points: [number, number][], segments = 64): THREE.BufferGeometry {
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
  bearing: THREE.BufferGeometry;
}

/**
 * A printed wheel finished like a racing tyre: a black tread with rounded shoulders, a stripe in the
 * signal colour on the outer sidewall, a dished graphite face and a machined cap over the hub, with
 * the bearing inside. `outward` is +1 when the face looks towards +z.
 */
function wheel(width: number, outward: 1 | -1): WheelPieces {
  const r = RACE_CAR.wheelRadius;
  const w = width / 2;
  const s = outward;
  // Lathe profiles run in (radius, axial) with the face at +axial; mirrored for the other side,
  // which also turns them inside out, so the other side reverses the order to keep faces outward.
  const f = (points: [number, number][]) => {
    const placed = points.map(([radius, axial]) => [radius, axial * s] as [number, number]);
    return s === 1 ? placed : placed.reverse();
  };
  const tread = lathe(
    f([
      [r - 1.6, -w + 0.05],
      [r - 0.85, -w + 0.3],
      [r - 0.28, -w + 0.85],
      [r, -w + 1.7],
      [r, w - 1.7],
      [r - 0.28, w - 0.85],
      [r - 0.85, w - 0.3],
      [r - 1.6, w - 0.05],
    ]),
  );
  const sidewalls = combine([
    lathe(
      f([
        [r - 1.6, w - 0.05],
        [r - 3.2, w - 0.3],
      ]),
    ),
    lathe(
      f([
        [r - 3.2, -w + 0.3],
        [r - 1.6, -w + 0.05],
      ]),
    ),
  ]);
  const face = lathe(
    f([
      [r - 3.2, w - 0.3],
      [r - 3.8, w - 0.7],
      [r - 5.6, w - 1.4],
      [r - 8.4, w - 1.7],
      [r - 9.4, w - 1.3],
      [r - 10.0, w - 0.9],
      [r - 11.0, w - 0.78],
    ]),
  );
  const inner = lathe(
    f([
      [0.01, -w + 0.3],
      [r - 3.2, -w + 0.3],
    ]),
  );
  // The stripe sits a hair proud of the sidewall, like paint on the rubber.
  const stripe = lathe(
    f([
      [r - 1.95, w - 0.07],
      [r - 2.55, w - 0.16],
    ]),
  );
  // The cap is the outermost point of the wheel, so it finishes flush with the width.
  const cap = lathe(
    f([
      [r - 11.0, w - 0.79],
      [2.9, w - 0.46],
      [2.0, w - 0.11],
      [0.01, w],
    ]),
  );
  const bearing = new THREE.CylinderGeometry(4, 4, 4, 32);
  bearing.rotateX(Math.PI / 2);
  bearing.translate(0, 0, s * (w - 3.4));
  return { rubber: combine([tread, sidewalls]), rim: combine([face, inner]), accent: stripe, chrome: cap, bearing };
}

/** NACA four-digit section, cosine-spaced, closed trailing edge; returns an outline from the trailing edge round the upper surface and back. */
function airfoil(camber: number, position: number, thickness: number, points = 22): [number, number][] {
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
  /** Half the span. */
  half: number;
  chord: (t: number) => number;
  /** Leading edge position along the car. */
  lead: (t: number) => number;
  /** Height of the chord line's leading edge. */
  height: (t: number) => number;
  /** Nose-down pitch in degrees; positive raises the trailing edge. */
  pitch: (t: number) => number;
  camber: number;
  thickness: number;
}

/** A wing lofted across the span from airfoil sections, with its tips closed. */
function wing(spec: WingSpec, stations = 32): THREE.BufferGeometry {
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
    const t = -1 + (2 * i) / stations;
    const chord = spec.chord(t);
    const pitch = THREE.MathUtils.degToRad(spec.pitch(t));
    const cos = Math.cos(pitch);
    const sin = Math.sin(pitch);
    outline.forEach(([u, v], j) => {
      const px = u * chord;
      const py = v * chord;
      positions.push(spec.lead(t) + px * cos - py * sin, spec.height(t) + px * sin + py * cos, t * spec.half);
      uvs.push(around[j]! * chord, t * spec.half);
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

function tube(points: [number, number, number][], radius: number, closed = false): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), closed, "centripetal");
  return new THREE.TubeGeometry(curve, 64, radius, 12, closed);
}

/** Round caps for a tube's open ends, so the halo's feet do not show as hollow pipes. */
function sphereAt(x: number, y: number, z: number, radius: number): THREE.BufferGeometry {
  const sphere = new THREE.SphereGeometry(radius, 16, 12);
  sphere.translate(x, y, z);
  return sphere;
}

export interface DecalSpec {
  key: DecalKey;
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number, number];
}

/**
 * Where the decals go, on both sides so nothing reads backwards from either: the number behind the
 * rear wheel, a sponsor on the shoulder of the chamber above it and the team along the neck, with a
 * sponsor along the top of the white nose. The shoulder decals lean with the surface so the type
 * is not squashed.
 */
const SHOULDER = 0.629;
export const DECALS: DecalSpec[] = [
  { key: "number", position: [88, 30, 12.9], rotation: [0, 0, 0], size: [13, 13, 7] },
  { key: "number", position: [88, 30, -12.9], rotation: [0, Math.PI, 0], size: [13, 13, 7] },
  { key: "sponsorPod", position: [63, 37.5, 10.4], rotation: [-SHOULDER, 0, 0], size: [22, 5.3, 6] },
  { key: "sponsorPod", position: [63, 37.5, -10.4], rotation: [SHOULDER, Math.PI, 0], size: [22, 5.3, 6] },
  { key: "team", position: [-29, 15, 4.8], rotation: [0, 0, 0], size: [25, 5.4, 5] },
  { key: "team", position: [-29, 15, -4.8], rotation: [0, Math.PI, 0], size: [25, 5.4, 5] },
  { key: "sponsorNose", position: [-86, 14, 0], rotation: [-Math.PI / 2, 0, 0], size: [15, 3.1, 6] },
];

/**
 * Decals projected onto the painted shell, lifted a hair off it so they never flicker through the
 * paint, with their texture coordinates moved onto the atlas region each one uses.
 */
function decalGeometry(shell: THREE.BufferGeometry, regions: DecalRegions): THREE.BufferGeometry | null {
  const target = new THREE.Mesh(shell);
  target.updateMatrixWorld(true);
  const pieces: THREE.BufferGeometry[] = [];
  for (const spec of DECALS) {
    const decal = new DecalGeometry(target, new THREE.Vector3(...spec.position), new THREE.Euler(...spec.rotation), new THREE.Vector3(...spec.size));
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

/** Paint on a part that is not the shell: the livery at that point along the car, high on the flank. */
function paintUv(geometry: THREE.BufferGeometry, v = 0.36, u?: number): THREE.BufferGeometry {
  const position = geometry.getAttribute("position");
  const uvs = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    uvs[i * 2] = u ?? liveryU(position.getX(i));
    uvs[i * 2 + 1] = v;
  }
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return geometry;
}

/**
 * A sidepod: it grows out of the body behind the cockpit, runs low along the chamber and carries
 * the rear axle to the wheel, so the air meets the pod rather than the wheel's flat inner face.
 * Mapped onto the livery so it carries the flank's colour with the dark floor under it.
 */
function sidepod(side: 1 | -1): THREE.BufferGeometry {
  const x0 = -2;
  const x1 = 73;
  const rings = 56;
  const around = 36;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const ease = (t: number) => t * t * (3 - 2 * t);
  for (let i = 0; i <= rings; i += 1) {
    const t = i / rings;
    const x = x0 + (x1 - x0) * t;
    // Rounded at the front, full from the chamber back, closed round behind the axle.
    const front = Math.sin((Math.min(1, t / 0.5) * Math.PI) / 2) ** 0.7;
    const back = t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1;
    const scale = front * back;
    const halfWidth = 3.7 * scale;
    const halfHeight = 5.0 * scale;
    const out = ease(Math.min(1, t / 0.55));
    const cz = side * (5.2 + 6.1 * out);
    const cy = 16.8 - 2.0 * out;
    for (let j = 0; j <= around; j += 1) {
      // Starting on the inside, where the seam is buried in the body.
      const angle = Math.PI + (2 * Math.PI * j) / around;
      const c = Math.cos(angle);
      const sn = Math.sin(angle);
      positions.push(x, cy + halfHeight * signPow(sn, 2 / 2.5), cz + side * halfWidth * signPow(c, 2 / 2.5));
      uvs.push(liveryU(x), side > 0 ? 0.25 + 0.17 * sn : 0.75 - 0.17 * sn);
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
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * The whole car as named parts, the way a team's own CAD export arrives: bodywork, both wings,
 * four wheels, both axles, the halo, the helmet, the cartridge and the tether guides. v3 was
 * exported before the cartridge was modelled, which is the one part it is short of.
 */
export function buildRaceCar(version: RaceCarVersion, materials: RaceCarMaterials, regions?: DecalRegions): THREE.Group {
  const car = new THREE.Group();
  car.name = `Car_${version}`;
  const { shell, bore } = bodyShell(version);
  const { frontAxleX, rearAxleX, wheelRadius } = RACE_CAR;

  // The rear axle runs under the chamber through a small fairing, painted with the body.
  const fairing = new THREE.CapsuleGeometry(4.6, 13, 8, 32);
  fairing.rotateX(Math.PI / 2);
  fairing.scale(1.45, 1, 1);
  fairing.translate(rearAxleX, 15.2, 0);
  paintUv(fairing, 0.12);

  // The fin along the top of the chamber, carrying the rear wing on its trailing edge.
  const fin = paintUv(
    plate(
      [
        [35, 41.0],
        [58, 44.4],
        [78, 47.2],
        [87.5, 48.5],
        [97.6, 49.9],
        [99.2, 41.2],
      ],
      1.2,
      0,
      1.3,
    ),
    0.47,
  );

  const bodyPieces: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [
    { geometry: combine([shell, fairing, fin, sidepod(1), sidepod(-1)]), material: materials.paint },
    { geometry: bore, material: materials.bore },
  ];
  const decals = regions && materials.decals ? decalGeometry(shell, regions) : null;
  if (decals) bodyPieces.push({ geometry: decals, material: materials.decals! });
  car.add(multi("Body", bodyPieces));

  // Front wing: a main plane in a shallow gull under the nose tip and a flap over its trailing
  // edge, between endplates that turn the air round the front wheels. v4 runs the main plane two
  // degrees steeper than v3.
  const frontPitch = version === "v4" ? 6 : 4;
  const mainPlane = wing({
    half: 31.4,
    chord: (t) => 16 - 3 * t * t,
    lead: (t) => -101.6 + 2.6 * t * t,
    height: (t) => 5.3 + 2.4 * t * t,
    pitch: (t) => frontPitch + 1.5 * t * t,
    camber: 0.04,
    thickness: 0.09,
  });
  const flap = wing({
    half: 31.4,
    chord: (t) => 7.6 - 1.2 * t * t,
    lead: (t) => -89.2 + 1.4 * t * t,
    height: (t) => 8.6 + 1.6 * t * t,
    pitch: (t) => 20 + 2 * t * t,
    camber: 0.05,
    thickness: 0.1,
  });
  const frontPlates = [-1, 1].map((side) =>
    plate(
      [
        [-104.4, 2.2],
        [-84.6, 2.2],
        [-81.6, 4.9],
        [-81.4, 13.2],
        [-86.4, 13.8],
        [-103.9, 9.4],
      ],
      0.8,
      side * 31.83,
      1.8,
    ),
  );
  // A painted cap along the top of each endplate ties the wing to the livery.
  const caps = [-1, 1].map((side) => {
    const cap = tube(
      [
        [-103.9, 9.4, side * 31.83],
        [-95, 11.6, side * 31.83],
        [-86.4, 13.8, side * 31.83],
        [-81.5, 13.25, side * 31.83],
      ],
      0.62,
    );
    return paintUv(cap, 0.36, liveryU(40));
  });
  car.add(
    multi("FrontWing", [
      { geometry: combine([mainPlane, flap, ...frontPlates]), material: materials.carbon },
      { geometry: combine(caps), material: materials.paint },
    ]),
  );

  // Rear wing: one plane with a lip on its trailing edge, sitting on the fin, between endplates
  // that carry the product's mark. v3's endplates were a millimetre shorter.
  const endplateTop = version === "v4" ? 57.78 : 56.78;
  const halfSpan = RACE_CAR.rearWingSpan / 2;
  const plateZ = halfSpan - 0.45 - 0.22;
  const rearWing = wing({
    half: plateZ - 0.2,
    chord: () => 16.4,
    lead: () => 85.6,
    height: (t) => 50.2 + 0.3 * t * t,
    pitch: () => 9,
    camber: 0.05,
    thickness: 0.1,
  });
  const lip = new THREE.BoxGeometry(0.6, 1.4, (plateZ - 0.2) * 2);
  lip.translate(101.55, 53.4, 0);
  const rearPlates = [-1, 1].map((side) =>
    paintUv(
      plate(
        [
          [83.4, 44.4],
          [104.4, 44.0],
          [104.6, endplateTop],
          [87.4, endplateTop],
          [83.4, 52.2],
        ],
        0.9,
        side * plateZ,
        1.6,
      ),
      0.36,
      liveryU(40),
    ),
  );
  const rearPieces: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [
    { geometry: combine([rearWing, lip]), material: materials.carbon },
    { geometry: combine(rearPlates), material: materials.paint },
  ];
  if (regions && materials.decals) {
    const outside = plateZ + 0.45 + 0.22 + 0.06;
    const centre: [number, number] = [95.2, (44.2 + endplateTop) / 2 - 0.4];
    rearPieces.push({ geometry: combine([flatDecal(regions.mark, centre, [16.5, 6.25], outside), flatDecal(regions.mark, centre, [16.5, 6.25], -outside)]), material: materials.decals });
  }
  car.add(multi("RearWing", rearPieces));

  // Wheels: 29 mm, narrow at the front and wider at the back, the outer faces 65 mm apart.
  const wheels: [string, number, number, number, 1 | -1][] = [
    ["Wheel_Front_Left", frontAxleX, 15, 17.5, 1],
    ["Wheel_Front_Right", frontAxleX, 15, 17.5, -1],
    ["Wheel_Rear_Left", rearAxleX, 16.5, 16, 1],
    ["Wheel_Rear_Right", rearAxleX, 16.5, 16, -1],
  ];
  const bearings: THREE.BufferGeometry[] = [];
  for (const [name, x, width, inner, side] of wheels) {
    const z = side * (inner + width / 2);
    const pieces = wheel(width, side);
    for (const geometry of Object.values(pieces)) geometry.translate(x, wheelRadius, z);
    bearings.push(pieces.bearing);
    car.add(
      multi(name, [
        { geometry: pieces.rubber, material: materials.rubber },
        { geometry: pieces.rim, material: materials.rim },
        { geometry: pieces.accent, material: materials.accent },
        { geometry: pieces.chrome, material: materials.chrome },
      ]),
    );
  }

  // Axles and the bearings they run in: inside the car, shown by the inside view.
  const axle = (x: number, reach: number) => {
    const rod = new THREE.CylinderGeometry(1.5, 1.5, reach * 2, 20);
    rod.rotateX(Math.PI / 2);
    rod.translate(x, wheelRadius, 0);
    return rod;
  };
  car.add(single("Axle_Front", combine([axle(frontAxleX, 31), ...bearings.slice(0, 2)]), materials.steel));
  car.add(single("Axle_Rear", combine([axle(rearAxleX, 31), ...bearings.slice(2)]), materials.steel));

  // The halo: a centre pillar in front of the helmet and a hoop over it, landing either side.
  const hoop = tube(
    [
      [18.6, 28.6, 6.4],
      [13.2, 33.1, 8.0],
      [5.2, 36.0, 7.8],
      [-1.8, 36.8, 4.4],
      [-4.4, 36.9, 0],
      [-1.8, 36.8, -4.4],
      [5.2, 36.0, -7.8],
      [13.2, 33.1, -8.0],
      [18.6, 28.6, -6.4],
    ],
    1.2,
  );
  const pillar = tube(
    [
      [-13.4, 21.6, 0],
      [-10.4, 28.6, 0],
      [-7.2, 34.4, 0],
      [-4.4, 36.9, 0],
    ],
    1.3,
  );
  car.add(single("Halo", combine([hoop, pillar, sphereAt(18.6, 28.6, 6.4, 1.2), sphereAt(18.6, 28.6, -6.4, 1.2), sphereAt(-4.4, 36.9, 0, 1.3)]), materials.carbon));

  // The helmet the rules ask for, visor forward and a stripe over the crown.
  const shape = (geometry: THREE.BufferGeometry) => {
    geometry.scale(1.14, 1, 0.94);
    geometry.translate(5.4, 30.4, 0);
    return geometry;
  };
  const helmet = shape(new THREE.SphereGeometry(5.7, 40, 24));
  const visor = shape(new THREE.SphereGeometry(5.82, 32, 8, -1.05, 2.1, 1.12, 0.62));
  const stripe = combine([shape(new THREE.SphereGeometry(5.76, 6, 24, -0.13, 0.26, 0, 1.4)), shape(new THREE.SphereGeometry(5.76, 6, 24, Math.PI - 0.13, 0.26, 0, 1.75))]);
  car.add(
    multi("Helmet", [
      { geometry: helmet, material: materials.helmet },
      { geometry: visor, material: materials.visor },
      { geometry: stripe, material: materials.accent },
    ]),
  );

  // The gas cartridge, seated in the chamber with its neck just inside the hole.
  if (version === "v4") {
    const { centreY } = RACE_CAR.chamber;
    const length = 60.4;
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
    canister.translate(BODY_SPAN.x1 - 0.8 - length - 1.2, centreY, 0);
    car.add(single("Canister", canister, materials.canister));
  }

  // Tether guides: two eyes on short stalks, low enough for the line along the track.
  const guide = (x: number, from: number) => {
    const eye = new THREE.TorusGeometry(1.9, 0.5, 10, 28);
    eye.rotateY(Math.PI / 2);
    eye.translate(x, 3.4, 0);
    const stalk = new THREE.CylinderGeometry(0.55, 0.55, from - 5.3, 10);
    stalk.translate(x, (from + 5.3) / 2, 0);
    return combine([eye, stalk]);
  };
  car.add(single("TetherGuide_Front", guide(-88, 5.4), materials.steel));
  car.add(single("TetherGuide_Rear", guide(rearAxleX + 3, 11.0), materials.steel));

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
    carbon: m("carbon", 0x15171b, 0.2, 0.45),
    rubber: m("rubber", 0x141518, 0, 0.75),
    rim: m("rim", 0x23262d, 0.4, 0.35),
    accent: m("accent", 0xff5a1f, 0.1, 0.4),
    chrome: m("chrome", 0xc9cdd3, 1, 0.25),
    steel: m("steel", 0xb9bec6, 1, 0.3),
    helmet: m("helmet", 0xf4f5f7, 0.1, 0.3),
    visor: m("visor", 0x0c0d12, 0.6, 0.08),
    canister: m("canister", 0xc9a45c, 1, 0.32),
    bore: m("bore", 0x0b0c0f, 0, 0.9),
  };
}
