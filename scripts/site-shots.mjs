/**
 * The product screenshots the public site shows, taken from the sample workspace so they are
 * always the real thing. Run with the built app serving on :3001 (`pnpm build && pnpm start -p 3001`):
 *
 *   pnpm site:shots
 *
 * Writes public/site/<screen>.png at 1280 x 800. The preview chrome is hidden so the pictures
 * read as a team's own workspace.
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3001";
const OUT = path.join(process.cwd(), "public", "site");
// The site shows the whole product, so the sample team is photographed on Pro.
const SHOTS = [
  { name: "race", route: "/preview/race?plan=pro", wait: 1200 },
  { name: "build", route: "/preview/car?plan=pro", wait: 1500 },
  { name: "plan", route: "/preview/plan?plan=pro", wait: 1200 },
  { name: "car", route: "/preview/car?tab=viewer&plan=pro", wait: 8000 },
  { name: "money", route: "/preview/money?plan=pro", wait: 1200 },
  { name: "marketing", route: "/preview/marketing?plan=pro", wait: 1200 },
  { name: "pitch", route: "/preview/pitch?plan=pro", wait: 1200 },
  { name: "portfolio", route: "/preview/portfolio?plan=pro", wait: 1200 },
  { name: "chat", route: "/preview/chat?plan=pro", wait: 1200 },
];

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? undefined, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, colorScheme: "light" });
for (const shot of SHOTS) {
  const page = await context.newPage();
  await page.goto(BASE + shot.route, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: ".preview-notice{display:none!important}.workspace-example{display:none!important}" });
  await page.waitForTimeout(shot.wait);
  const file = path.join(OUT, `${shot.name}.png`);
  await page.screenshot({ path: file, type: "png" });
  console.log(`${shot.name}: ${Math.round(fs.statSync(file).size / 1024)} KB`);
  await page.close();
}
await browser.close();
