/**
 * The site's pictures of the car, photographed from the sample car's own file (v4, the model Claude
 * Design made of the Falcon 07) so they are the real thing rather than an illustration of it. Run with the built app serving on :3001
 * (`pnpm build && pnpm start -p 3001`):
 *
 *   pnpm site:graphics
 *
 * Writes public/site/car-*.jpg and car-drawing-*.png, plus car-drawing.json with where the car
 * sits in each drawing, which the page uses to lay dimension lines over it, and share.jpg, the card
 * a shared link shows, taken last because it stands the new poster on the front page's stage.
 *
 * Also writes a still beside each sample model in public/demo, the viewer's own first frame with
 * its transparency, which the 3D viewer shows while the file loads. `ONLY=viewer` makes just those.
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3001";
const ONLY = process.env.ONLY ?? "";
const OUT = path.join(process.cwd(), "public", "site");
const DEMO = path.join(process.cwd(), "public", "demo");
/** The viewer's stills, at the panel's usual shape on a laptop. */
const VIEWER = [
  { file: "car-v4.webp", model: "v4" },
  { file: "car-v3.webp", model: "v3" },
  { file: "showcase-car.webp", model: "showcase" },
];
/** The front page's poster: the live car's first frame, transparent, at the stage's 16:10 box. */
const POSTER = { file: "stage-car.webp", query: "look=hero&model=v4&mood=dark&glow=0&yaw=38&pitch=14&zoom=1", width: 1600, height: 1000 };
const STILLS = [
  { file: "car-card.jpg", query: "look=studio&view=card&zoom=0.78", width: 640, height: 400, scale: 2 },
  { file: "car-exploded.jpg", query: "look=exploded&view=iso&zoom=0.88", width: 1200, height: 800, scale: 1.5 },
  { file: "car-inside.jpg", query: "look=inside&view=hero&zoom=0.84", width: 1200, height: 800, scale: 1.5 },
  { file: "car-drawing-side.png", query: "look=drawing&view=side", width: 1400, height: 520, scale: 2, info: "side" },
  { file: "car-drawing-top.png", query: "look=drawing&view=top", width: 1400, height: 520, scale: 2, info: "top" },
];

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? undefined, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const still of ONLY && ONLY !== "viewer" ? [] : VIEWER) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 1.5 });
  const page = await context.newPage();
  await page.goto(`${BASE}/render/car?look=viewer&model=${still.model}`, { waitUntil: "networkidle" });
  await page.waitForSelector("body[data-ready='1']", { timeout: 120000 });
  const url = await page.evaluate(() => window.still("image/webp", 0.82));
  const file = path.join(DEMO, still.file);
  fs.writeFileSync(file, Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
  console.log(`${still.file}: ${Math.round(fs.statSync(file).size / 1024)} KB`);
  await context.close();
}
if (ONLY === "viewer") {
  await browser.close();
  process.exit(0);
}
{
  const context = await browser.newContext({ viewport: { width: POSTER.width, height: POSTER.height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(`${BASE}/render/car?${POSTER.query}`, { waitUntil: "networkidle" });
  await page.waitForSelector("body[data-ready='1']", { timeout: 60000 });
  const url = await page.evaluate(() => window.still("image/webp", 0.9));
  fs.writeFileSync(path.join(OUT, POSTER.file), Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
  console.log(`${POSTER.file}: ${Math.round(fs.statSync(path.join(OUT, POSTER.file)).size / 1024)} KB`);
  await context.close();
}
const drawings = {};
for (const still of STILLS) {
  const context = await browser.newContext({ viewport: { width: still.width, height: still.height }, deviceScaleFactor: still.scale, colorScheme: "light" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto(`${BASE}/render/car?${still.query}`, { waitUntil: "networkidle" });
  await page.waitForSelector("body[data-ready='1']", { timeout: 60000 });
  const file = path.join(OUT, still.file);
  await page.screenshot({ path: file, type: still.file.endsWith(".png") ? "png" : "jpeg", quality: still.file.endsWith(".png") ? undefined : 86 });
  if (still.info) drawings[still.info] = JSON.parse((await page.evaluate(() => document.body.dataset.info)) ?? "{}");
  console.log(`${still.file}: ${Math.round(fs.statSync(file).size / 1024)} KB${errors.length ? " ERRORS " + errors.join(" | ") : ""}`);
  await context.close();
}
fs.writeFileSync(path.join(OUT, "car-drawing.json"), JSON.stringify(drawings, null, 2) + "\n");
console.log("car-drawing.json:", JSON.stringify(drawings));
{
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: "light" });
  const page = await context.newPage();
  await page.goto(`${BASE}/render/share`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((image) => image.complete && image.naturalWidth > 0));
  const file = path.join(OUT, "share.jpg");
  await page.screenshot({ path: file, type: "jpeg", quality: 90 });
  console.log(`share.jpg: ${Math.round(fs.statSync(file).size / 1024)} KB`);
  await context.close();
}
await browser.close();
