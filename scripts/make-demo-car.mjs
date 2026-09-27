/**
 * Writes the sample team's v3 as a GLB file and records both sample files' real sizes in
 * src/lib/car/examples.json, so the figure on screen cannot drift from the file it describes.
 *
 * v4, the car the site shows, is the model Claude Design made of the Falcon 07, taken into
 * public/demo/car-v4.glb as exported by scripts/adopt-car.mjs; nothing here writes it. v3, the team's
 * earlier version, is modelled from the same car's drawings in src/lib/car/race-car.ts and painted
 * in src/lib/car/livery.ts; the browser builds it, paints it and exports it through /render/car.
 * Run with the app serving on :3001, then pack the new file for the web:
 *
 *   pnpm car:demo && pnpm car:compress
 */
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:3001";

/**
 * three's exporter names the nodes but not the meshes under them. Fusion and Blender name both,
 * and the viewer counts a part with several finishes as one part by those names, so copy each
 * node's name onto its mesh and write the file back.
 */
function nameMeshes(glb) {
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString("utf8"));
  for (const node of json.nodes ?? []) if (node.mesh !== undefined && node.name) json.meshes[node.mesh].name = node.name;
  let text = JSON.stringify(json);
  while (Buffer.byteLength(text) % 4 !== 0) text += " ";
  const chunk = Buffer.from(text, "utf8");
  const rest = glb.subarray(20 + jsonLength);
  const header = Buffer.alloc(20);
  header.write("glTF", 0, "ascii");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(20 + chunk.length + rest.length, 8);
  header.writeUInt32LE(chunk.length, 12);
  header.write("JSON", 16, "ascii");
  return Buffer.concat([header, chunk, rest]);
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? undefined, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const v4 = readFileSync(new URL("../public/demo/car-v4.glb", import.meta.url));
const manifest = { v4: { file: "/demo/car-v4.glb", name: "car-v4.glb", format: "glb", bytes: v4.length } };
for (const [version, model] of [["v3", "race-v3"]]) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto(`${BASE}/render/car?look=export&model=${model}`, { waitUntil: "networkidle" });
  await page.waitForSelector("body[data-ready='1']", { timeout: 120000 });
  const base64 = await page.evaluate(() => window.glb);
  if (!base64 || errors.length) throw new Error(`export of ${version} failed: ${errors.join(" | ") || "no file"}`);
  const bytes = nameMeshes(Buffer.from(base64, "base64"));
  writeFileSync(new URL(`../public/demo/car-${version}.glb`, import.meta.url), bytes);
  manifest[version] = { file: `/demo/car-${version}.glb`, name: `car-${version}.glb`, format: "glb", bytes: bytes.length };
  console.log(`car-${version}.glb ${Math.round(bytes.length / 1024)} kB`);
  await page.close();
}
await browser.close();
writeFileSync(new URL("../src/lib/car/examples.json", import.meta.url), `${JSON.stringify({ v4: manifest.v4, v3: manifest.v3 }, null, 2)}\n`);
