/**
 * The product screenshots the public site shows, taken from the sample workspace so they are
 * always the real thing. Run with the built app serving on :3001 (`pnpm build && pnpm start -p 3001`):
 *
 *   pnpm site:shots
 *   ONLY=plan,race pnpm site:shots    (just those)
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
  // Scrolled to the month, so the picture shows the busy weeks rather than the empty start of it.
  { name: "plan", route: "/preview/plan?plan=pro", wait: 1200, month: true },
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
// The calendar's one-time note on how it works is for a first visit, not for the site's pictures.
await context.addInitScript(() => {
  try {
    localStorage.setItem("pitwall.calendar.how", "read");
  } catch {
    // The note shows; the picture is still right.
  }
});
const only = process.env.ONLY ? new Set(process.env.ONLY.split(",")) : null;
for (const shot of SHOTS.filter((entry) => !only || only.has(entry.name))) {
  const page = await context.newPage();
  await page.goto(BASE + shot.route, { waitUntil: "networkidle" });
  // The page header is drawn solid, so what scrolled under it does not show through its blur.
  await page.addStyleTag({ content: ".preview-notice{display:none!important}.workspace-example{display:none!important}.workspace-page-header{background:var(--background)!important;backdrop-filter:none!important}" });
  await page.waitForTimeout(shot.wait);
  if (shot.month) {
    await page.evaluate(() => {
      const header = document.querySelector(".workspace-page-header");
      const month = [...document.querySelectorAll("section")].find((section) => section.querySelector("[aria-label='Next month']"));
      if (!header || !month) throw new Error("The calendar's month was not found");
      month.style.scrollMarginTop = `${header.getBoundingClientRect().height + 12}px`;
      month.scrollIntoView({ block: "start" });
    });
    await page.waitForTimeout(300);
  }
  const file = path.join(OUT, `${shot.name}.png`);
  await page.screenshot({ path: file, type: "png" });
  console.log(`${shot.name}: ${Math.round(fs.statSync(file).size / 1024)} KB`);
  await page.close();
}
await browser.close();
