/**
 * Fetches the showcase car: a finished, fully textured model somebody else published, so a team can
 * see what a real render looks like in the viewer before their own car is anywhere near done.
 *
 * It is the Khronos glTF sample asset "Car Concept", which is CC-BY-4.0 and therefore may be
 * redistributed as long as the credit travels with it. That credit is written into
 * src/lib/car/showcase.json and shown on screen beside the model. Do not swap this for a model from
 * a hosting site without checking its licence: most published team cars are not redistributable,
 * which is why none of them is in here.
 *
 * Run: node scripts/fetch-showcase-car.mjs
 */
import { writeFileSync } from "node:fs";

const BASE = "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CarConcept";
const OUT = new URL("../public/demo/showcase-car.glb", import.meta.url);
const MANIFEST = new URL("../src/lib/car/showcase.json", import.meta.url);

async function grab(path, binary = false) {
  const response = await fetch(`${BASE}/${path}`);
  if (!response.ok) throw new Error(`${response.status} for ${path}`);
  return binary ? Buffer.from(await response.arrayBuffer()) : response.json();
}

const metadata = await grab("metadata.json");
const licence = metadata.legal.find((entry) => entry.spdx === "CC-BY-4.0");
if (!licence) throw new Error("the model is no longer CC-BY-4.0, so it cannot be shipped: check the licence before changing this");

const model = await grab("glTF-Binary/CarConcept.glb", true);
writeFileSync(OUT, model);

writeFileSync(
  MANIFEST,
  `${JSON.stringify(
    {
      file: "/demo/showcase-car.glb",
      name: "showcase-car.glb",
      format: "glb",
      bytes: model.length,
      // Declared rather than guessed: it is a full-size road car, and the guess assumes a car of
      // the class this product is for, which is about a fifth of a metre long.
      unit: "m",
      title: "Car Concept",
      artist: licence.artist,
      owner: licence.owner,
      year: licence.year,
      licence: licence.spdx,
      licenceUrl: licence.licenceUrl ?? licence.licenseUrl,
      source: "Khronos glTF sample assets",
      sourceUrl: "https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept",
    },
    null,
    2,
  )}\n`,
);

console.log(`showcase-car.glb ${Math.round(model.length / 1024 / 1024 * 10) / 10} MB · ${licence.spdx} · ${licence.artist} / ${licence.owner}`);
