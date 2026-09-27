/**
 * Makes the sample cars light enough for a school's Wi-Fi. Geometry is packed with meshopt
 * (EXT_meshopt_compression, which three's own decoder opens in src/lib/car/gltf.ts), and the
 * showcase car's PNG textures become WebP. The livery on v3 and v4 stays JPEG so its lettering
 * stays sharp. A file that is already packed is left alone, so this can follow either car script:
 *
 *   pnpm car:compress        (after pnpm car:demo, or scripts/adopt-car.mjs)
 *
 * The tool is fetched by npx as it runs; it is not one of the app's dependencies. The sizes the
 * app shows are then written from the files as they are.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const TOOL = ["--yes", "@gltf-transform/cli@4"];
const CARS = [
  { file: "public/demo/car-v4.glb", webp: false },
  { file: "public/demo/car-v3.glb", webp: false },
  { file: "public/demo/showcase-car.glb", webp: true },
];

/** The extensions a binary glTF says it uses, from its JSON chunk. */
function extensionsOf(file) {
  const glb = readFileSync(file);
  const length = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + length).toString("utf8"));
  return json.extensionsUsed ?? [];
}

const run = (args) => execFileSync("npx", [...TOOL, ...args], { stdio: ["ignore", "ignore", "inherit"] });

for (const car of CARS) {
  if (extensionsOf(car.file).includes("EXT_meshopt_compression")) {
    console.log(`${car.file}: already packed, ${statSync(car.file).size} bytes`);
    continue;
  }
  const before = statSync(car.file).size;
  const scratch = path.join(tmpdir(), `car-${process.pid}-${path.basename(car.file)}`);
  let source = car.file;
  if (car.webp) {
    run(["webp", source, `${scratch}.webp.glb`, "--quality", "88"]);
    source = `${scratch}.webp.glb`;
  }
  run(["meshopt", source, `${scratch}.packed.glb`]);
  renameSync(`${scratch}.packed.glb`, car.file);
  rmSync(`${scratch}.webp.glb`, { force: true });
  console.log(`${car.file}: ${before} -> ${statSync(car.file).size} bytes`);
}

// The sizes the app shows, so the figure on screen cannot drift from the file it describes.
const examplesFile = "src/lib/car/examples.json";
const examples = JSON.parse(readFileSync(examplesFile, "utf8"));
for (const entry of Object.values(examples)) entry.bytes = statSync(path.join("public", entry.file)).size;
writeFileSync(examplesFile, `${JSON.stringify(examples, null, 2)}\n`);
const showcaseFile = "src/lib/car/showcase.json";
const showcase = JSON.parse(readFileSync(showcaseFile, "utf8"));
showcase.bytes = statSync(path.join("public", showcase.file)).size;
writeFileSync(showcaseFile, `${JSON.stringify(showcase, null, 2)}\n`);
