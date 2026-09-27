/**
 * Opens the snapshot the way a host serves it: over http, inside an iframe, under a content
 * security policy that lets a page fetch only its own files: no `data:` and no `blob:` in
 * connect-src. The offline copy on file:// has no policy at all, so it hid a blank 3D viewer for a
 * whole release: the example car was fetched as a data: URI and the policy refused the connection.
 * A policy that still allowed blob: then hid a white car on the landing: the loader fetched the
 * livery through blob: addresses, and the preview's host refuses them. This asserts the car
 * arrives, and arrives painted.
 *
 * Run: node scripts/make-snapshot.mjs .snapshot && node scripts/check-snapshot.mjs .snapshot
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const dir = process.argv[2] ?? ".snapshot";
const PORT = 3102;
// What a sandboxed host allows: pictures from data: and blob:, but fetches of its own files only, and no data: stylesheets.
const CSP = "default-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self'";
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".glb": "model/gltf-binary" };

const server = http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.split("?")[0]).replace(/^\//, "") || "index.html";
  const file = path.join(dir, name);
  if (!file.startsWith(path.resolve(dir)) && !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(name)] ?? "application/octet-stream", "content-security-policy": CSP });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(PORT, resolve));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? undefined, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, colorScheme: "dark" });
const problems = [];
const page = await context.newPage();
page.on("pageerror", (error) => problems.push(`page error: ${String(error).slice(0, 160)}`));
page.on("console", (message) => {
  const text = message.text();
  if (/Refused|Content Security|Fetch API cannot load/i.test(text)) problems.push(`refused: ${text.slice(0, 160)}`);
});

// In an iframe, because that is how the page is embedded once published.
await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: "domcontentloaded" });
await page.evaluate((port) => { document.getElementById("pw").src = `http://localhost:${port}/workspace-car-viewer.html`; }, PORT);
await page.waitForTimeout(12000);

const frame = page.frames().find((candidate) => /car-viewer/.test(candidate.url()));
const seen = frame
  ? await frame.evaluate(() => {
      const text = document.body.innerText;
      const still = document.querySelector('img[src$="car-v4.webp"]');
      return {
        canvas: !!document.querySelector("canvas"),
        parts: Number((/Parts\s+(\d+)/.exec(text) ?? [])[1] ?? 0),
        triangles: (/([\d,]+)\s+triangles/.exec(text) ?? [])[1] ?? "",
        failed: /Could not read that file/.test(text),
        still: !!still && still.complete && still.naturalWidth > 0,
      };
    })
  : { canvas: false, parts: 0, triangles: "", failed: true, still: false };

// The borrowed car is the one thing carried beside the page rather than inside it, so it is the
// one thing a policy can still refuse. Check it the same way, by opening it.
let showcase = "not offered";
try {
  const button = frame.locator("text=Open a finished model").first();
  if (await button.isVisible({ timeout: 2000 })) {
    await button.click();
    await page.waitForTimeout(25000);
    showcase = await frame.evaluate(() => {
      const text = document.body.innerText;
      const parts = Number((/Parts\s+(\d+)/.exec(text) ?? [])[1] ?? 0);
      if (/Could not read that file/.test(text)) return "refused";
      return parts > 50 ? "opens" : `only ${parts} parts`;
    });
  }
} catch {
  showcase = "could not be opened";
}
// Done with the viewer: its borrowed car holds a great deal of graphics memory, which the pages
// after it need for their own cars.
await page.close();

// A workspace screen must hydrate against the file it is served from: React throws when the
// server markup and the client render disagree, and then the preview notice and the lit nav item
// vanish with the error. Open Today the same way and expect both to stay.
const hydrated = await context.newPage();
const hydrationErrors = [];
hydrated.on("pageerror", (error) => hydrationErrors.push(String(error).slice(0, 160)));
await hydrated.goto(`http://localhost:${PORT}/workspace-today.html`, { waitUntil: "load" });
await hydrated.waitForTimeout(3000);
const today = await hydrated.evaluate(() => ({
  notice: !!document.querySelector(".preview-notice"),
  active: !!document.querySelector('[data-active="true"], [aria-current="page"]'),
}));
await hydrated.close();

/**
 * How much of a picture is the car's blue livery, and how much is bright white. A car drawn
 * without its livery is its white base paint all over: no blue at all (a painted one is about a
 * sixth blue in its box, a white one about a quarter white). Decoded on a blank page, which has no
 * policy to refuse the picture.
 */
async function paintOf(png) {
  const scratch = await context.newPage();
  const share = await scratch.evaluate(async (src) => {
    const picture = new Image();
    picture.src = src;
    await picture.decode();
    const canvas = document.createElement("canvas");
    canvas.width = picture.width;
    canvas.height = picture.height;
    const draw = canvas.getContext("2d");
    draw.drawImage(picture, 0, 0);
    const { data } = draw.getImageData(0, 0, canvas.width, canvas.height);
    let blue = 0;
    let white = 0;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      if (b > 140 && b - r > 50 && b - g > 50) blue += 1;
      else if (r > 200 && g > 200 && b > 200) white += 1;
    }
    const total = data.length / 4;
    return { blue: Math.round((blue / total) * 1000) / 1000, white: Math.round((white / total) * 1000) / 1000 };
  }, `data:image/png;base64,${png.toString("base64")}`);
  await scratch.close();
  return share;
}
const painted = (share) => share.blue > 0.05 && share.blue > share.white;

// The site's front door: the page the preview opens on. A blank landing was reported once; never again.
const landing = await context.newPage();
const landingErrors = [];
landing.on("pageerror", (error) => landingErrors.push(String(error).slice(0, 160)));
await landing.goto(`http://localhost:${PORT}/landing.html`, { waitUntil: "load" });
await landing.waitForTimeout(3000);
const loaded = (selector) => landing.evaluate((s) => { const img = document.querySelector(s); return !!img && img.complete && img.naturalWidth > 0; }, selector);
const front = await landing.evaluate(() => {
  const h1 = document.querySelector("h1");
  return { headline: h1 ? h1.innerText.trim().slice(0, 40) : "", visible: !!h1 && h1.getBoundingClientRect().height > 0 && Number(getComputedStyle(h1).opacity) > 0.9 };
});
front.picture = await loaded(".site-show-panel:not([hidden]) .site-show-shot img");
// Switch to another part of the season: its picture must come from the snapshot too, not from a path only a server would answer.
await landing.locator(".site-show-tabs button").nth(3).click();
await landing.waitForTimeout(2500);
front.secondPicture = await loaded(".site-show-panel:not([hidden]) .site-show-shot img");
// The car's own pictures: the poster on the stage, the live car that takes over from it, and both
// drawings in the engineering band.
front.render = await loaded(".stage-car img");
front.live = await landing.waitForSelector(".stage[data-live=true]", { timeout: 20000 }).then(() => true, () => false);
// Once the poster has faded, the live car must wear its livery, still and after a reader moves
// the pointer over it and scrolls a little, which is when a white one was seen.
front.paint = [];
if (front.live) {
  // Back up to the stage: switching the pictures above scrolled the page down to them.
  await landing.evaluate(() => window.scrollTo(0, 0));
  await landing.waitForTimeout(2000);
  front.paint.push(await paintOf(await landing.screenshot({ clip: await landing.locator(".stage-car").boundingBox() })));
  await landing.mouse.move(700, 450);
  await landing.mouse.move(780, 500, { steps: 8 });
  await landing.evaluate(async () => {
    for (let step = 0; step < 10; step += 1) {
      window.scrollBy(0, 20);
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
  });
  await landing.waitForTimeout(1500);
  front.paint.push(await paintOf(await landing.screenshot({ clip: await landing.locator(".stage-car").boundingBox() })));
  await landing.evaluate(() => window.scrollTo(0, 0));
}
await landing.locator("#outcomes").scrollIntoViewIfNeeded();
await landing.waitForTimeout(1500);
front.levers = await landing.evaluate(() => document.querySelectorAll("#outcomes .race-levers li").length);
front.faqLink = await landing.evaluate(() => [...document.querySelectorAll("a")].some((a) => /faq\.html$/.test(a.getAttribute("href") ?? "")));
await landing.close();

// The questions moved off the front page to one of their own.
const questions = await context.newPage();
const questionErrors = [];
questions.on("pageerror", (error) => questionErrors.push(String(error).slice(0, 160)));
await questions.goto(`http://localhost:${PORT}/faq.html`, { waitUntil: "load" });
await questions.waitForTimeout(2000);
const faqPage = await questions.evaluate(() => ({ headline: !!document.querySelector("h1") && document.querySelector("h1").getBoundingClientRect().height > 0, items: document.querySelectorAll(".site-faq dt").length }));
await questions.close();

// The offline copy is opened straight off a disk, where a page may not fetch the files beside it:
// its cars come in as scripts instead. The live car must still take over, painted, and the 3D
// viewer must still get its car.
const disk = await context.newPage();
const diskErrors = [];
const diskRefused = [];
disk.on("pageerror", (error) => diskErrors.push(String(error).slice(0, 160)));
disk.on("requestfailed", (request) => diskRefused.push(request.url().split("/").pop()));
await disk.goto(`file://${path.resolve(dir)}/landing.html`, { waitUntil: "load" });
const offline = { live: await disk.waitForSelector(".stage[data-live=true]", { timeout: 30000 }).then(() => true, () => false), paint: null, parts: 0 };
if (offline.live) {
  await disk.waitForTimeout(2000);
  offline.paint = await paintOf(await disk.screenshot({ clip: await disk.locator(".stage-car").boundingBox() }));
}
await disk.goto(`file://${path.resolve(dir)}/workspace-car-viewer.html`, { waitUntil: "load" });
await disk.waitForTimeout(12000);
offline.parts = await disk.evaluate(() => Number((/Parts\s+(\d+)/.exec(document.body.innerText) ?? [])[1] ?? 0));
await disk.close();

// The season guide: a page of its own, with its chart drawn and its picture loaded.
const guide = await context.newPage();
const guideErrors = [];
guide.on("pageerror", (error) => guideErrors.push(String(error).slice(0, 160)));
await guide.goto(`http://localhost:${PORT}/guide.html`, { waitUntil: "load" });
await guide.waitForTimeout(3000);
const guidePage = await guide.evaluate(() => ({
  headline: !!document.querySelector("h1") && document.querySelector("h1").getBoundingClientRect().height > 0,
  chart: document.querySelectorAll(".guide-chart svg rect").length,
  picture: (() => { const img = document.querySelector(".site-hero-art img"); return !!img && img.complete && img.naturalWidth > 0; })(),
}));
await guide.close();

// The tour goes from screen to screen in files that load from scratch, carrying its place in the address.
const tour = await context.newPage();
const tourErrors = [];
tour.on("pageerror", (error) => tourErrors.push(String(error).slice(0, 160)));
await tour.goto(`http://localhost:${PORT}/workspace-today.html?tour=1`, { waitUntil: "load" });
await tour.waitForTimeout(3000);
const tourSteps = [];
for (let i = 0; i < 3; i += 1) {
  tourSteps.push(await tour.evaluate(() => document.querySelector(".tour-card [data-tour-step]")?.textContent?.trim() ?? ""));
  if (i === 2) break;
  const card = tour.locator(".tour-card");
  await card.getByRole("button", { name: "Next", exact: true }).or(card.getByRole("link", { name: "Next", exact: true })).first().click();
  await tour.waitForTimeout(3500);
}
const tourPage = tour.url().split("/").pop();
await tour.close();

// A new team's first five minutes, with nothing but the files: the event, a teammate who joins,
// the sample car, the plan and its first step, ending on Today as the team sees it.
const start = await context.newPage();
const startErrors = [];
start.on("pageerror", (error) => startErrors.push(String(error).slice(0, 160)));
await start.goto(`http://localhost:${PORT}/workspace-start.html`, { waitUntil: "load" });
await start.waitForTimeout(2500);
const firstRun = { done: false, error: "" };
try {
  await start.getByRole("button", { name: "Next", exact: true }).click();
  await start.getByText("Noa joined").first().waitFor({ timeout: 10000 });
  await start.getByRole("button", { name: /Use the sample car/ }).click();
  await start.getByRole("button", { name: "Make the plan" }).click();
  await start.getByRole("button", { name: "Done", exact: true }).click();
  const counted = (await start.getByText("5 of 6 done").count()) > 0;
  // Drawn once the page runs, the link is followed the way a reader follows it: by a click.
  await start.getByRole("link", { name: "Open Today" }).click();
  await start.waitForURL(/workspace-today\.html$/, { timeout: 10000 });
  firstRun.done = counted;
} catch (error) {
  firstRun.error = String(error).split("\n")[0].slice(0, 160);
}
await start.close();

// What a team shares: the Share screen, and the sample's own page, which it opens as a file.
const share = await context.newPage();
const shareErrors = [];
share.on("pageerror", (error) => shareErrors.push(String(error).slice(0, 160)));
await share.goto(`http://localhost:${PORT}/workspace-share.html`, { waitUntil: "load" });
await share.waitForTimeout(2000);
const sharing = { opens: "", card: await share.getByRole("figure").count(), page: { team: "", powered: false } };
// The link is drawn once the page runs, so it is followed the way a reader follows it: by a click.
await share.getByRole("link", { name: "Open" }).first().click();
await share.waitForURL(/shared-sample\.html$/, { timeout: 10000 }).catch(() => undefined);
sharing.opens = share.url().split("/").pop();
await share.waitForTimeout(1000);
sharing.page = await share.evaluate(() => ({ team: document.querySelector("h1")?.textContent ?? "", powered: document.body.textContent.includes("Powered by SubOne") }));
await share.close();

await browser.close();
server.close();

const faults = [];
for (const error of [...new Set(landingErrors)].slice(0, 3)) faults.push(`the landing threw: ${error}`);
if (!front.visible) faults.push(`the landing's headline is not visible (${JSON.stringify(front.headline)})`);
if (!front.picture) faults.push("the landing's product picture did not load");
if (!front.secondPicture) faults.push("the landing's picture did not load after switching to another part");
if (!front.render) faults.push("the car's poster on the landing did not load");
if (!front.live) faults.push("the live car on the landing never took over from its poster");
for (const [index, share] of front.paint.entries()) if (!painted(share)) faults.push(`the live car on the landing is drawn without its livery ${index === 0 ? "at rest" : "after a move and a scroll"} (${share.blue} blue, ${share.white} white)`);
if (front.levers < 2) faults.push(`the landing's race figure lists ${front.levers} changes`);
if (!front.faqLink) faults.push("the landing does not link to the questions' page");
for (const error of [...new Set(questionErrors)].slice(0, 3)) faults.push(`the questions' page threw: ${error}`);
if (!faqPage.headline || faqPage.items < 6) faults.push(`the questions' page shows ${faqPage.items} questions`);
if (!seen.still) faults.push("the 3D viewer's still of the car did not load");
for (const name of [...new Set(diskRefused)].slice(0, 5)) faults.push(`opened from a disk, a page asked for ${name} and was refused`);
for (const error of [...new Set(diskErrors)].slice(0, 3)) faults.push(`opened from a disk, a page threw: ${error}`);
if (!offline.live) faults.push("opened from a disk, the live car on the landing never took over from its poster");
if (offline.paint && !painted(offline.paint)) faults.push(`opened from a disk, the live car is drawn without its livery (${offline.paint.blue} blue, ${offline.paint.white} white)`);
if (offline.parts < 2) faults.push(`opened from a disk, the 3D viewer shows ${offline.parts} parts, so its car never arrived`);
for (const error of [...new Set(guideErrors)].slice(0, 3)) faults.push(`the guide threw: ${error}`);
if (!guidePage.headline) faults.push("the guide's headline is not visible");
if (guidePage.chart < 9) faults.push(`the guide's season chart drew ${guidePage.chart} bars`);
if (!guidePage.picture) faults.push("the guide's picture did not load");
for (const error of [...new Set(tourErrors)].slice(0, 3)) faults.push(`the tour threw: ${error}`);
if (tourSteps.join("|") !== "1 of 7|2 of 7|3 of 7") faults.push(`the tour went ${JSON.stringify(tourSteps)}, ending on ${tourPage}`);
for (const error of [...new Set(hydrationErrors)].slice(0, 3)) faults.push(`Today threw while hydrating: ${error}`);
if (!today.notice) faults.push("the preview notice is gone from Today after hydration");
if (!today.active) faults.push("no nav item is marked active on Today after hydration");
if (!seen.canvas) faults.push("no canvas");
if (seen.failed) faults.push("said it could not read the model");
if (seen.parts < 2) faults.push(`only ${seen.parts} parts, so the model never arrived`);
for (const problem of [...new Set(problems)].slice(0, 5)) faults.push(problem);
for (const error of [...new Set(startErrors)].slice(0, 3)) faults.push(`the first run threw: ${error}`);
if (!firstRun.done) faults.push(`the first run did not reach Today${firstRun.error ? `: ${firstRun.error}` : ""}`);
for (const error of [...new Set(shareErrors)].slice(0, 3)) faults.push(`sharing threw: ${error}`);
if (sharing.opens !== "shared-sample.html") faults.push(`the public page's link opens ${sharing.opens}`);
if (sharing.card < 1) faults.push("the race card is missing from Share");
if (sharing.page.team !== "Falcon Racing" || !sharing.page.powered) faults.push(`the sample's shared page shows ${JSON.stringify(sharing.page)}`);

if (showcase !== "opens" && showcase !== "not offered") faults.push(`the borrowed car ${showcase}`);
console.log(`canvas ${seen.canvas ? "yes" : "no"} · parts ${seen.parts} · ${seen.triangles || "no"} triangles · borrowed car ${showcase} · Today hydrates ${hydrationErrors.length === 0 && today.notice && today.active ? "clean" : "with faults"} · landing ${front.visible && front.picture && front.secondPicture && front.render && front.live && front.levers >= 2 && front.faqLink && landingErrors.length === 0 ? "shows" : "faulty"} · questions ${faqPage.items} · viewer still ${seen.still ? "shown" : "missing"}, car ${front.live && front.paint.length > 0 && front.paint.every(painted) ? "live and painted" : "not live and painted"} · from a disk the car is ${offline.live && offline.paint && painted(offline.paint) ? "live and painted" : "not live and painted"} and the viewer has ${offline.parts} parts · guide ${guideErrors.length === 0 && guidePage.headline && guidePage.picture ? "shows" : "faulty"} · tour ${tourSteps.join(", ")} on ${tourPage} · first run ${firstRun.done ? "reaches Today" : "stops"} · shared page ${sharing.page.team ? "shows" : "missing"}`);
console.log(faults.length === 0 ? "the car renders under a content security policy, in an iframe" : `FAILED\n  ${faults.join("\n  ")}`);
process.exit(faults.length === 0 ? 0 : 1);
