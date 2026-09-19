/**
 * Writes the example car as two GLB files, one per version, so the viewer has a real shape to open
 * before a team uploads its own. The geometry lives in scripts/lib/car.mjs; this only picks the two
 * specifications, writes the files, and records their real sizes in src/lib/car/examples.json so the
 * figure on screen cannot drift from the file it describes.
 *
 * Run: node scripts/make-demo-car.mjs
 */
import { writeFileSync } from "node:fs";
import { buildCarParts, MATERIALS } from "./lib/car.mjs";
import { buildGlb } from "./lib/glb.mjs";

const v4 = buildGlb(buildCarParts({ noseStretch: 1, twoElementRearWing: true, halo: true, sidepods: true }), MATERIALS);
const v3 = buildGlb(buildCarParts({ noseStretch: 1.2, twoElementRearWing: false, halo: false, sidepods: false, engineCoverFin: false }), MATERIALS);
writeFileSync(new URL("../public/demo/car-v4.glb", import.meta.url), v4);
writeFileSync(new URL("../public/demo/car-v3.glb", import.meta.url), v3);

const manifest = {
  v4: { file: "/demo/car-v4.glb", name: "car-v4.glb", format: "glb", bytes: v4.length },
  v3: { file: "/demo/car-v3.glb", name: "car-v3.glb", format: "glb", bytes: v3.length },
};
writeFileSync(new URL("../src/lib/car/examples.json", import.meta.url), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`car-v4.glb ${Math.round(v4.length / 1024)} kB · car-v3.glb ${Math.round(v3.length / 1024)} kB`);
