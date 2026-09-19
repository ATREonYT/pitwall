/**
 * Writes the example car as two real GLB files, one per version, so the viewer has something to
 * load before a team uploads anything of their own. Every part is its own named node, spelled the
 * way a team would name it in CAD, because the viewer maps a click back to a part by that name.
 *
 * Run: node scripts/make-demo-car.mjs
 */
import { writeFileSync } from "node:fs";

// ---------------------------------------------------------------- geometry

/** Flat-shaded triangles. Positions and normals are per corner, so edges stay crisp. */
function mesh() {
  return { positions: [], normals: [], indices: [] };
}

function quad(m, a, b, c, d) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n) || 1;
  const normal = [n[0] / len, n[1] / len, n[2] / len];
  const base = m.positions.length / 3;
  for (const p of [a, b, c, d]) {
    m.positions.push(p[0], p[1], p[2]);
    m.normals.push(normal[0], normal[1], normal[2]);
  }
  m.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/** A box given by two opposite corners. */
function box(m, [x0, y0, z0], [x1, y1, z1]) {
  const p = (x, y, z) => [x, y, z];
  quad(m, p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)); // front
  quad(m, p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0)); // back
  quad(m, p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0)); // left
  quad(m, p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1)); // right
  quad(m, p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0)); // top
  quad(m, p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)); // bottom
}

/** A box whose far end is tapered towards a smaller cross-section: the nose and the body block. */
function taper(m, x0, x1, half0, half1, y0a, y1a, y0b, y1b) {
  const a = [
    [x0, y0a, -half0], [x0, y0a, half0], [x0, y1a, half0], [x0, y1a, -half0],
  ];
  const b = [
    [x1, y0b, -half1], [x1, y0b, half1], [x1, y1b, half1], [x1, y1b, -half1],
  ];
  quad(m, a[1], b[1], b[2], a[2]); // +z flank
  quad(m, b[0], a[0], a[3], b[3]); // -z flank
  quad(m, a[2], b[2], b[3], a[3]); // top
  quad(m, a[0], b[0], b[1], a[1]); // bottom
  quad(m, a[0], a[1], a[2], a[3]); // near cap
  quad(m, b[1], b[0], b[3], b[2]); // far cap
}

/** A cylinder around the z axis: wheels and axles. */
function cylinder(m, cx, cy, z0, z1, radius, segments = 24) {
  for (let i = 0; i < segments; i += 1) {
    const t0 = (i / segments) * Math.PI * 2;
    const t1 = ((i + 1) / segments) * Math.PI * 2;
    const p0 = [cx + Math.cos(t0) * radius, cy + Math.sin(t0) * radius];
    const p1 = [cx + Math.cos(t1) * radius, cy + Math.sin(t1) * radius];
    quad(m, [p0[0], p0[1], z0], [p1[0], p1[1], z0], [p1[0], p1[1], z1], [p0[0], p0[1], z1]);
    quad(m, [cx, cy, z1], [p0[0], p0[1], z1], [p1[0], p1[1], z1], [cx, cy, z1]);
    quad(m, [cx, cy, z0], [p1[0], p1[1], z0], [p0[0], p0[1], z0], [cx, cy, z0]);
  }
}

/** A thin aerofoil plate, optionally pitched about its leading edge. */
function wing(m, x, span, chord, thickness, y, angleDeg) {
  const a = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const half = span / 2;
  const at = (dx, dy, z) => [x + dx * cos - dy * sin, y + dx * sin + dy * cos, z];
  const corners = [
    [0, 0], [chord, 0], [chord, thickness], [0, thickness],
  ].map(([dx, dy]) => [dx, dy]);
  const near = corners.map(([dx, dy]) => at(dx, dy, -half));
  const far = corners.map(([dx, dy]) => at(dx, dy, half));
  quad(m, near[0], near[1], near[2], near[3]);
  quad(m, far[1], far[0], far[3], far[2]);
  quad(m, near[1], far[1], far[2], near[2]);
  quad(m, far[0], near[0], near[3], far[3]);
  quad(m, near[3], near[2], far[2], far[3]);
  quad(m, far[0], far[1], near[1], near[0]);
}

// ---------------------------------------------------------------- glTF

const MATERIALS = [
  { name: "paint", pbrMetallicRoughness: { baseColorFactor: [0.36, 0.55, 0.94, 1], metallicFactor: 0.15, roughnessFactor: 0.45 } },
  { name: "carbon", pbrMetallicRoughness: { baseColorFactor: [0.09, 0.1, 0.13, 1], metallicFactor: 0.3, roughnessFactor: 0.55 } },
  { name: "rubber", pbrMetallicRoughness: { baseColorFactor: [0.07, 0.07, 0.08, 1], metallicFactor: 0.0, roughnessFactor: 0.9 } },
  { name: "alloy", pbrMetallicRoughness: { baseColorFactor: [0.72, 0.75, 0.8, 1], metallicFactor: 0.9, roughnessFactor: 0.3 } },
  { name: "balsa", pbrMetallicRoughness: { baseColorFactor: [0.82, 0.71, 0.5, 1], metallicFactor: 0.0, roughnessFactor: 0.8 } },
];

function build(parts) {
  const chunks = [];
  let offset = 0;
  const accessors = [];
  const bufferViews = [];
  const meshes = [];
  const nodes = [];

  const pushView = (data, target) => {
    // glTF wants each view aligned to four bytes.
    while (offset % 4 !== 0) {
      chunks.push(Buffer.alloc(1));
      offset += 1;
    }
    const buffer = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: buffer.length, target });
    chunks.push(buffer);
    offset += buffer.length;
    return bufferViews.length - 1;
  };

  for (const part of parts) {
    const { positions, normals, indices } = part.mesh;
    const pos = new Float32Array(positions);
    const nor = new Float32Array(normals);
    const idx = new Uint32Array(indices);

    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pos.length; i += 3) {
      for (let k = 0; k < 3; k += 1) {
        min[k] = Math.min(min[k], pos[i + k]);
        max[k] = Math.max(max[k], pos[i + k]);
      }
    }

    const posView = pushView(pos, 34962);
    const norView = pushView(nor, 34962);
    const idxView = pushView(idx, 34963);

    accessors.push({ bufferView: posView, componentType: 5126, count: pos.length / 3, type: "VEC3", min, max });
    const posAccessor = accessors.length - 1;
    accessors.push({ bufferView: norView, componentType: 5126, count: nor.length / 3, type: "VEC3" });
    const norAccessor = accessors.length - 1;
    accessors.push({ bufferView: idxView, componentType: 5125, count: idx.length, type: "SCALAR" });
    const idxAccessor = accessors.length - 1;

    meshes.push({ name: part.name, primitives: [{ attributes: { POSITION: posAccessor, NORMAL: norAccessor }, indices: idxAccessor, material: part.material }] });
    nodes.push({ name: part.name, mesh: meshes.length - 1 });
  }

  const bin = Buffer.concat(chunks);
  const json = {
    asset: { version: "2.0", generator: "Pit Wall example car" },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes,
    materials: MATERIALS,
    accessors,
    bufferViews,
    buffers: [{ byteLength: bin.length }],
  };

  const jsonBuffer = Buffer.from(JSON.stringify(json), "utf8");
  const jsonPadded = Buffer.concat([jsonBuffer, Buffer.alloc((4 - (jsonBuffer.length % 4)) % 4, 0x20)]);
  const binPadded = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4, 0)]);

  const header = Buffer.alloc(12);
  header.write("glTF", 0, "ascii");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonPadded.length + 8 + binPadded.length, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonPadded.length, 0);
  jsonHeader.write("JSON", 4, "ascii");

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binPadded.length, 0);
  binHeader.write("BIN\0", 4, "ascii");

  return Buffer.concat([header, jsonHeader, jsonPadded, binHeader, binPadded]);
}

// ---------------------------------------------------------------- the car
// Millimetres, x along the car, y up, z across. 210 long, 65 wide, 58 tall.

function car({ noseLength, rearWingAngle, shroud }) {
  const parts = [];
  const add = (name, material, draw) => {
    const m = mesh();
    draw(m);
    parts.push({ name, material, mesh: m });
  };

  add("body_main", 0, (m) => taper(m, 55, 170, 16, 22, 12, 46, 10, 40));
  add("nose_cone", 0, (m) => taper(m, 55 - noseLength, 55, 6, 16, 14, 26, 12, 46));
  add("cartridge_housing", 4, (m) => {
    cylinder(m, 0, 0, 0, 1, 1); // keeps the part non-empty if the shape below changes
    m.positions.length = 0;
    m.normals.length = 0;
    m.indices.length = 0;
    box(m, [170, 14, -13], [206, 40, 13]);
  });
  add("front_wing", 1, (m) => {
    wing(m, 20, 62, 26, 2.5, 8, -6);
    box(m, [18, 6, -31], [46, 22, -28]);
    box(m, [18, 6, 28], [46, 22, 31]);
  });
  add("rear_wing", 1, (m) => {
    wing(m, 176, 58, 30, 2.5, 50, rearWingAngle);
    box(m, [178, 40, -29], [184, 54, -26]);
    box(m, [178, 40, 26], [184, 54, 29]);
  });
  add("axle_front", 3, (m) => cylinder(m, 46, 11, -33, 33, 1.6, 16));
  add("axle_rear", 3, (m) => cylinder(m, 168, 11, -33, 33, 1.6, 16));
  add("wheel_front_left", 2, (m) => cylinder(m, 46, 11, -33, -25, 14.5));
  add("wheel_front_right", 2, (m) => cylinder(m, 46, 11, 25, 33, 14.5));
  add("wheel_rear_left", 2, (m) => cylinder(m, 168, 11, -33, -25, 14.5));
  add("wheel_rear_right", 2, (m) => cylinder(m, 168, 11, 25, 33, 14.5));
  add("tether_guide_front", 3, (m) => box(m, [62, 2, -3], [76, 8, 3]));
  add("tether_guide_rear", 3, (m) => box(m, [150, 2, -3], [164, 8, 3]));
  add("ballast", 3, (m) => box(m, [82, 13, -8], [98, 21, 8]));
  if (shroud) add("rear_shroud", 1, (m) => taper(m, 150, 176, 20, 24, 30, 48, 34, 50));
  return build(parts);
}

writeFileSync(new URL("../public/demo/car-v4.glb", import.meta.url), car({ noseLength: 30, rearWingAngle: 8, shroud: false }));
writeFileSync(new URL("../public/demo/car-v3.glb", import.meta.url), car({ noseLength: 34, rearWingAngle: 6, shroud: true }));
console.log("wrote public/demo/car-v4.glb and car-v3.glb");
