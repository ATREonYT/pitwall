/**
 * Takes a car exported from a design tool as the sample team's v4: public/demo/car-v4.glb.
 *
 *   node scripts/adopt-car.mjs path/to/car.glb      (or a .b64.txt holding the same file in base64)
 *
 * The file is kept as exported with one exception. The viewer treats each named node as one part
 * of the car, so a piece the export filed under the wrong node would be picked, exploded and
 * counted as the wrong part. Within each part, pieces whose boxes touch belong together, and the
 * group with the most vertices is the part itself; a group that touches none of it and lies
 * wholly inside another part's box is moved to that part (the smallest, if several hold it).
 * Nothing is moved in space; only the JSON that says which node owns which piece changes, and the
 * report says what moved. Run `pnpm car:demo` and then `pnpm car:compress` afterwards, which packs
 * the file for the web and records its new size in examples.json.
 */
import { readFileSync, writeFileSync } from "node:fs";

const source = process.argv[2];
if (!source) throw new Error("usage: node scripts/adopt-car.mjs <car.glb | car.b64.txt>");
let bytes = readFileSync(source);
if (bytes.subarray(0, 4).toString("ascii") !== "glTF") {
  const text = bytes.toString("utf8").trim();
  bytes = Buffer.from(text.slice(text.indexOf(",") + 1), "base64");
}
if (bytes.subarray(0, 4).toString("ascii") !== "glTF") throw new Error(`${source} is not a binary glTF file`);

const jsonLength = bytes.readUInt32LE(12);
const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString("utf8"));
const binary = bytes.subarray(20 + jsonLength);

const boxOf = (primitives) => {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const primitive of primitives) {
    const accessor = json.accessors[primitive.attributes.POSITION];
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], accessor.min[axis]);
      max[axis] = Math.max(max[axis], accessor.max[axis]);
    }
  }
  return { min, max };
};
const inside = (a, b, slack = 0.01) => a.min.every((value, axis) => value >= b.min[axis] - slack && a.max[axis] <= b.max[axis] + slack);
const touch = (a, b, slack = 0.05) => a.min.every((value, axis) => value <= b.max[axis] + slack && a.max[axis] >= b.min[axis] - slack);
const volume = (box) => box.max.reduce((product, value, axis) => product * Math.max(value - box.min[axis], 1e-6), 1);
const vertices = (primitives) => primitives.reduce((sum, primitive) => sum + json.accessors[primitive.attributes.POSITION].count, 0);

// The positions are only where the part is when its node does not move it; every sample part so far
// sits at the origin, and a moved piece has to land in the same place under its new node.
const parts = json.nodes.filter((node) => node.mesh !== undefined);
for (const node of parts) {
  if (node.translation || node.rotation || node.scale || node.matrix) throw new Error(`${node.name} is moved by its node; move its pieces by hand`);
}

/** A part's pieces in groups whose boxes touch, largest group first. */
function groups(primitives) {
  const left = [...primitives];
  const found = [];
  while (left.length) {
    const group = [left.shift()];
    for (let grown = true; grown; ) {
      grown = false;
      for (const primitive of [...left]) {
        if (group.some((member) => touch(boxOf([member]), boxOf([primitive])))) {
          group.push(primitive);
          left.splice(left.indexOf(primitive), 1);
          grown = true;
        }
      }
    }
    found.push(group);
  }
  return found.sort((a, b) => vertices(b) - vertices(a));
}

const moved = [];
const plan = [];
for (const node of parts) {
  const [, ...strays] = groups(json.meshes[node.mesh].primitives);
  for (const stray of strays) {
    const box = boxOf(stray);
    const homes = parts.filter((other) => other !== node && inside(box, boxOf(json.meshes[other.mesh].primitives)));
    if (homes.length === 0) continue;
    homes.sort((a, b) => volume(boxOf(json.meshes[a.mesh].primitives)) - volume(boxOf(json.meshes[b.mesh].primitives)));
    plan.push({ from: node, to: homes[0], stray });
  }
}
// Decided on the file as exported, then applied, so one move cannot change where another goes.
for (const { from, to, stray } of plan) {
  const source = json.meshes[from.mesh];
  for (const primitive of stray) {
    source.primitives.splice(source.primitives.indexOf(primitive), 1);
    json.meshes[to.mesh].primitives.push(primitive);
    const material = primitive.material === undefined ? null : json.materials[primitive.material];
    moved.push(`${material?.name ?? "a piece"}: ${from.name} -> ${to.name}`);
    // A finish named for the part it came from is renamed for the part it now belongs to, unless
    // the old part still uses it too.
    if (material?.name?.endsWith(`(${from.name})`) && !source.primitives.some((other) => other.material === primitive.material)) {
      material.name = material.name.replace(`(${from.name})`, `(${to.name})`);
    }
  }
}

let text = JSON.stringify(json);
while (Buffer.byteLength(text) % 4 !== 0) text += " ";
const chunk = Buffer.from(text, "utf8");
const header = Buffer.alloc(20);
header.write("glTF", 0, "ascii");
header.writeUInt32LE(2, 4);
header.writeUInt32LE(20 + chunk.length + binary.length, 8);
header.writeUInt32LE(chunk.length, 12);
header.write("JSON", 16, "ascii");
const out = Buffer.concat([header, chunk, binary]);
writeFileSync(new URL("../public/demo/car-v4.glb", import.meta.url), out);

console.log(`car-v4.glb ${out.length} bytes, ${parts.length} parts, from ${json.asset?.generator ?? "an unnamed exporter"}`);
console.log(moved.length ? `moved: ${moved.join("; ")}` : "nothing moved");
