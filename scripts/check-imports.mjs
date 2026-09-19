/**
 * Opens the example car in every shape a team's CAD actually exports and checks the viewer reads
 * each one: the parts it finds, the triangles, the real size in millimetres and the units it
 * inferred. A file that refuses to open here would refuse to open for a team, so this runs against
 * the real screen rather than against the loader in isolation.
 *
 * Needs a built app already serving:
 *   pnpm build && pnpm start -p 3001 &
 *   node scripts/make-fixtures.mjs .fixtures
 *   node scripts/check-imports.mjs .fixtures http://localhost:3001
 */
import { chromium } from "@playwright/test";

const DIR = process.argv[2] ?? ".fixtures";
const BASE = process.argv[3] ?? "http://localhost:3001";
const PARTS = 22;

const CASES = [
  { tool: "Fusion · GLB (mm)", files: ["fusion-millimetres.glb"], parts: PARTS, unit: "mm" },
  { tool: "Blender · GLB (m)", files: ["blender-metres.glb"], parts: PARTS, unit: "m" },
  { tool: "Blender · glTF + bin", files: ["blender-separate.gltf", "car.bin"], parts: PARTS, unit: "mm" },
  { tool: "Blender · glTF embedded", files: ["blender-embedded.gltf"], parts: PARTS, unit: "mm" },
  { tool: "Blender · OBJ + MTL", files: ["blender.obj", "car.mtl"], parts: PARTS, unit: "mm" },
  { tool: "Blender · OBJ alone", files: ["blender.obj"], parts: PARTS, unit: "mm" },
  { tool: "Fusion · binary STL", files: ["fusion-binary.stl"], parts: 1, unit: "mm" },
  { tool: "Inventor · ASCII STL", files: ["inventor-ascii.stl"], parts: 1, unit: "mm" },
  { tool: "SolidWorks · STL (inches)", files: ["solidworks-inches.stl"], parts: 1, unit: "in" },
  { tool: "Onshape · STEP", files: ["onshape.step"], refused: true },
  // The failure in Alex's screenshot: a glTF handed over without the .bin sitting next to it.
  { tool: "glTF without its .bin", files: ["blender-separate.gltf"], says: "select the whole set" },
];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? undefined, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, colorScheme: "dark" });
const rows = [];
let failures = 0;

for (const testCase of CASES) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 120)));
  await page.goto(`${BASE}/preview/car?tab=viewer`, { waitUntil: "networkidle" });
  await page.waitForTimeout(3500);
  await page.setInputFiles('input[type="file"][accept*=".glb"]', testCase.files.map((name) => `${DIR}/${name}`));
  await page.waitForTimeout(testCase.files.some((name) => /\.(stl|obj)$/.test(name)) ? 9000 : 6000);

  const seen = await page.evaluate(() => {
    const text = document.body.innerText;
    const shown = [...document.querySelectorAll(".row-title")]
      .map((node) => node.textContent.trim())
      .find((label) => /\.(glb|gltf|obj|stl|step)$/i.test(label));
    const parts = /Parts\s+(\d+)/.exec(text);
    const readout = /(\d[\d,]*)\s+triangles\s+·\s+([\d.]+ × [\d.]+ × [\d.]+) mm/.exec(text);
    const unit = [...document.querySelectorAll('button[aria-pressed="true"]')]
      .map((button) => button.textContent.trim())
      .find((label) => ["mm", "cm", "m", "in"].includes(label));
    return {
      parts: parts ? Number(parts[1]) : 0,
      triangles: readout?.[1] ?? "",
      size: readout?.[2] ?? "",
      unit: unit ?? "",
      shown: shown ?? "",
      failed: /Could not read that file/.test(text),
      refused: /need converting first/.test(text),
      message: (/Could not read that file[^\n]*/.exec(text) ?? [""])[0],
    };
  });

  const main = testCase.files[0];
  let verdict = "ok";
  if (testCase.says) {
    if (!seen.failed) verdict = "should have failed";
    else if (!seen.message.includes(testCase.says)) verdict = `said "${seen.message.slice(0, 60)}"`;
  } else if (testCase.refused) {
    if (!seen.refused) verdict = "should have said it needs converting";
    else if (seen.shown === main) verdict = "loaded a file it cannot read";
  } else if (seen.failed) verdict = "could not read it";
  // The example already on screen is the same car, so the figures alone would look right even if
  // the upload did nothing. The name proves the file on screen is the one that was handed over.
  else if (seen.shown !== main) verdict = `still showing ${seen.shown || "nothing"}`;
  else if (seen.parts < testCase.parts) verdict = `only ${seen.parts} parts, wanted ${testCase.parts}`;
  else if (seen.unit !== testCase.unit) verdict = `read as ${seen.unit || "?"}, wanted ${testCase.unit}`;
  if (errors.length > 0) verdict += ` · ${errors[0]}`;
  if (verdict !== "ok") failures += 1;
  rows.push({ ...seen, tool: testCase.tool, verdict });
  await page.close();
}

await browser.close();
const pad = (value, width) => String(value).padEnd(width);
console.log(pad("EXPORT", 28) + pad("ON SCREEN", 26) + pad("PARTS", 7) + pad("TRIANGLES", 11) + pad("SIZE (mm)", 22) + pad("UNIT", 6) + "RESULT");
for (const row of rows) {
  const shown = row.refused ? "refused, kept the example" : row.failed ? "explained the missing file" : row.shown || "-";
  const bare = row.refused || row.failed;
  console.log(pad(row.tool, 28) + pad(shown, 26) + pad(bare ? "-" : row.parts || "-", 7) + pad(bare ? "-" : row.triangles || "-", 11) + pad(bare ? "-" : row.size || "-", 22) + pad(bare ? "-" : row.unit || "-", 6) + row.verdict);
}
console.log(failures === 0 ? "\nevery export opened, and the one missing a companion file said so" : `\n${failures} of ${CASES.length} did not open`);
process.exit(failures === 0 ? 0 : 1);
