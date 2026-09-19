/**
 * Writes the example car in every shape a team's CAD actually exports, so the viewer's importer can
 * be tested against the real thing rather than against one happy path.
 *
 * Run: node scripts/make-fixtures.mjs <outputDirectory>
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { buildCarParts, MATERIALS } from "./lib/car.mjs";
import { buildGlb } from "./lib/glb.mjs";

const out = process.argv[2];
if (!out) throw new Error("give me an output directory");
mkdirSync(out, { recursive: true });

const parts = buildCarParts({});
const baked = parts.map((part) => ({ name: part.name, meshes: part.primitives.map(({ surface }) => surface.finish()) }));

/** Every triangle in the car, in one list, optionally scaled. */
function triangles(scale = 1) {
  const list = [];
  for (const part of baked) {
    for (const mesh of part.meshes) {
      for (let i = 0; i < mesh.indices.length; i += 3) {
        const points = [];
        for (let k = 0; k < 3; k += 1) {
          const index = mesh.indices[i + k];
          points.push([mesh.positions[index * 3] * scale, mesh.positions[index * 3 + 1] * scale, mesh.positions[index * 3 + 2] * scale]);
        }
        const index = mesh.indices[i];
        list.push({ points, normal: [mesh.normals[index * 3], mesh.normals[index * 3 + 1], mesh.normals[index * 3 + 2]] });
      }
    }
  }
  return list;
}

// ---------------------------------------------------------------- STL

/** What Fusion, Inventor and SolidWorks write: one solid, no parts, no colour. */
function stlBinary(scale = 1) {
  const list = triangles(scale);
  const buffer = Buffer.alloc(84 + list.length * 50);
  buffer.write("Exported by Autodesk Fusion", 0, "ascii");
  buffer.writeUInt32LE(list.length, 80);
  let offset = 84;
  for (const { points, normal } of list) {
    for (const value of normal) {
      buffer.writeFloatLE(value, offset);
      offset += 4;
    }
    for (const point of points) {
      for (const value of point) {
        buffer.writeFloatLE(value, offset);
        offset += 4;
      }
    }
    buffer.writeUInt16LE(0, offset);
    offset += 2;
  }
  return buffer;
}

function stlAscii(scale = 1) {
  const lines = ["solid car"];
  for (const { points, normal } of triangles(scale)) {
    lines.push(`  facet normal ${normal.map((v) => v.toExponential(6)).join(" ")}`);
    lines.push("    outer loop");
    for (const point of points) lines.push(`      vertex ${point.map((v) => v.toExponential(6)).join(" ")}`);
    lines.push("    endloop");
    lines.push("  endfacet");
  }
  lines.push("endsolid car");
  return Buffer.from(lines.join("\n"), "utf8");
}

// ---------------------------------------------------------------- OBJ

/** What a Blender or SolidWorks OBJ export looks like: groups, normals and a companion .mtl. */
function objAndMtl(scale = 1) {
  const lines = ["# Exported by Blender", "mtllib car.mtl"];
  const normals = ["# normals"];
  let vertexBase = 1;
  let normalBase = 1;
  const body = [];
  for (const part of baked) {
    body.push(`o ${part.name}`);
    for (const [index, mesh] of part.meshes.entries()) {
      for (let i = 0; i < mesh.positions.length; i += 3) {
        lines.push(`v ${(mesh.positions[i] * scale).toFixed(5)} ${(mesh.positions[i + 1] * scale).toFixed(5)} ${(mesh.positions[i + 2] * scale).toFixed(5)}`);
      }
      for (let i = 0; i < mesh.normals.length; i += 3) {
        normals.push(`vn ${mesh.normals[i].toFixed(5)} ${mesh.normals[i + 1].toFixed(5)} ${mesh.normals[i + 2].toFixed(5)}`);
      }
      body.push(`usemtl ${MATERIALS[index === 0 ? 0 : 1].name}`);
      for (let i = 0; i < mesh.indices.length; i += 3) {
        const face = [0, 1, 2]
          .map((k) => {
            const local = mesh.indices[i + k];
            return `${vertexBase + local}//${normalBase + local}`;
          })
          .join(" ");
        body.push(`f ${face}`);
      }
      vertexBase += mesh.positions.length / 3;
      normalBase += mesh.normals.length / 3;
    }
  }
  const mtl = MATERIALS.map((material) => {
    const [r, g, b] = material.pbrMetallicRoughness.baseColorFactor;
    return `newmtl ${material.name}\nKd ${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)}\nKs 0.2 0.2 0.2\nNs 60\nd 1\n`;
  }).join("\n");
  return { obj: Buffer.from([...lines, ...normals, ...body].join("\n"), "utf8"), mtl: Buffer.from(mtl, "utf8") };
}

// ---------------------------------------------------------------- glTF

/** glTF with its buffer in a companion .bin, which is Blender's "glTF Separate". */
function gltfSeparate(scale = 1) {
  const glb = buildGlb(parts, MATERIALS, "Khronos glTF Blender I/O");
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString("utf8"));
  const binStart = 20 + jsonLength + 8;
  const bin = glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLength));
  if (scale !== 1) for (const node of json.nodes) node.scale = [scale, scale, scale];
  json.buffers[0].uri = "car.bin";
  return { gltf: Buffer.from(JSON.stringify(json, null, 1), "utf8"), bin: Buffer.from(bin) };
}

/** glTF with the buffer inline as a data URI, which is Blender's "glTF Embedded". */
function gltfEmbedded() {
  const { gltf, bin } = gltfSeparate();
  const json = JSON.parse(gltf.toString("utf8"));
  json.buffers[0].uri = `data:application/octet-stream;base64,${bin.toString("base64")}`;
  return Buffer.from(JSON.stringify(json), "utf8");
}

// ---------------------------------------------------------------- write

const written = [];
const write = (name, data) => {
  writeFileSync(`${out}/${name}`, data);
  written.push(`${name} ${Math.round(data.length / 1024)} kB`);
};

write("fusion-millimetres.glb", buildGlb(parts, MATERIALS, "Autodesk Fusion glTF export"));
write("blender-metres.glb", (() => {
  const glb = buildGlb(parts, MATERIALS, "Khronos glTF Blender I/O v4.2.6");
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString("utf8"));
  // Blender works in metres, so a 210 mm car leaves it as 0.21 units long.
  for (const node of json.nodes) node.scale = [0.001, 0.001, 0.001];
  const jsonBuffer = Buffer.from(JSON.stringify(json), "utf8");
  const padded = Buffer.concat([jsonBuffer, Buffer.alloc((4 - (jsonBuffer.length % 4)) % 4, 0x20)]);
  const binStart = 20 + jsonLength;
  const rest = glb.subarray(binStart);
  const header = Buffer.alloc(12);
  header.write("glTF", 0, "ascii");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + padded.length + rest.length, 8);
  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(padded.length, 0);
  jsonHeader.write("JSON", 4, "ascii");
  return Buffer.concat([header, jsonHeader, padded, rest]);
})());

const separate = gltfSeparate();
write("blender-separate.gltf", separate.gltf);
write("car.bin", separate.bin);
write("blender-embedded.gltf", gltfEmbedded());

write("fusion-binary.stl", stlBinary());
write("inventor-ascii.stl", stlAscii());
write("solidworks-inches.stl", stlBinary(1 / 25.4));

const obj = objAndMtl();
write("blender.obj", obj.obj);
write("car.mtl", obj.mtl);

write("onshape.step", Buffer.from("ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION((''),'2;1');\nENDSEC;\nDATA;\nENDSEC;\nEND-ISO-10303-21;\n", "utf8"));

console.log(written.join("\n"));
