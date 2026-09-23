/**
 * The brand files in `public/brand`, and the favicon, drawn from the same two things the app
 * draws: the mark's path (src/lib/brand.ts) and the name set in Geist with its weight split. The
 * lettering is outlined, so the SVGs look the same on a machine without the font. PNG exports and
 * the overview sheet are rendered in Chromium from those SVGs.
 *
 *   CHROMIUM=/opt/pw-browsers/chromium node scripts/make-brand.mjs
 */
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { chromium } from "@playwright/test";

const require = createRequire(import.meta.url);
const root = join(dirname(new URL(import.meta.url).pathname), "..");
const out = join(root, "public/brand");
const fontkit = require("next/dist/compiled/@next/font/dist/fontkit").default;
// Geist comes in with next/font; pnpm keeps it in its store rather than at the top of node_modules.
const store = join(root, "node_modules/.pnpm");
const geist = join(store, readdirSync(store).find((entry) => entry.startsWith("geist@")), "node_modules/geist/dist/fonts/geist-sans");

const brand = readFileSync(join(root, "src/lib/brand.ts"), "utf8");
const MARK = /export const MARK = "([^"]+)"/.exec(brand)[1];
const NAME = JSON.parse(readFileSync(join(root, "src/messages/en.json"), "utf8")).app.name;
const at = NAME.slice(1).search(/[A-Z]/);
const [HEAVY, LIGHT] = (at < 0 ? [NAME, ""] : [NAME.slice(0, at + 1), NAME.slice(at + 1)]).map((half) => half.toUpperCase());

const INK = "#161616";
const WHITE = "#ffffff";
/** The name's tracking in the app's wordmark, 0.14 em. */
const TRACKING = 0.14;

// The weights the app's wordmark uses: extrabold for the first half, regular for the second.
const variable = fontkit(readFileSync(join(geist, "Geist-Variable.ttf")));
const bold = variable.getVariation({ wght: 800 });
const light = variable.getVariation({ wght: 400 });
const em = variable.unitsPerEm;
const cap = variable.capHeight;

/** A run of capitals as one outlined path in font units, baseline at y = 0, and its advance. */
function outline(font, text, x0) {
  const run = font.layout(text);
  let x = x0;
  const parts = [];
  run.glyphs.forEach((glyph, index) => {
    // Font units run y-up; SVG runs y-down.
    parts.push(glyph.path.scale(1, -1).translate(x, 0).toSVG());
    x += run.positions[index].xAdvance + TRACKING * em;
  });
  return { d: parts.join(""), end: x - TRACKING * em };
}

const heavy = outline(bold, HEAVY, 0);
const lighter = outline(light, LIGHT, heavy.end + TRACKING * em);
const nameWidth = lighter.end;
const nameD = heavy.d + lighter.d;

/** The mark sized so its numeral stands a touch taller than the capitals, as in the app. */
const markScale = (cap * 1.12) / 24;
const markBox = 32 * markScale;
const gap = 0.42 * cap;
const round = (value) => Math.round(value * 100) / 100;

function lockup(colour) {
  const pad = 0.3 * cap;
  const width = markBox + gap + nameWidth;
  const top = -cap - (markBox - cap) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${round(-pad)} ${round(top - pad)} ${round(width + 2 * pad)} ${round(markBox + 2 * pad)}"><g fill="${colour}"><g transform="translate(0 ${round(top)}) scale(${round(markScale)})"><path fill-rule="evenodd" d="${MARK}"/></g><path transform="translate(${round(markBox + gap)} 0)" d="${nameD}"/></g></svg>\n`;
}

function stacked(colour) {
  const pad = 0.3 * cap;
  const big = markBox * 2.2;
  const width = Math.max(big, nameWidth);
  const nameTop = big + 0.55 * cap;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${round(-pad)} ${round(-pad)} ${round(width + 2 * pad)} ${round(nameTop + cap + 2 * pad)}"><g fill="${colour}"><g transform="translate(${round((width - big) / 2)} 0) scale(${round((markScale * big) / markBox)})"><path fill-rule="evenodd" d="${MARK}"/></g><path transform="translate(${round((width - nameWidth) / 2)} ${round(nameTop + cap)})" d="${nameD}"/></g></svg>\n`;
}

const mark = (colour) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="${colour}" fill-rule="evenodd" d="${MARK}"/></svg>\n`;
/** The app icon: the mark in white on graphite, in the rounded square phones cut icons to. */
const icon = (size, background = INK, colour = WHITE) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}"><rect width="32" height="32" rx="7" fill="${background}"/><g transform="translate(5.6 5.6) scale(0.65)"><path fill="${colour}" fill-rule="evenodd" d="${MARK}"/></g></svg>\n`;

// Clear out the previous name's files before writing this one's.
for (const file of readdirSync(out)) rmSync(join(out, file));
const files = {
  "mark-black.svg": mark(INK),
  "mark-white.svg": mark(WHITE),
  "logo-black.svg": lockup(INK),
  "logo-white.svg": lockup(WHITE),
  "stacked-black.svg": stacked(INK),
  "stacked-white.svg": stacked(WHITE),
  "favicon.svg": icon(32),
  "app-icon.svg": icon(512),
  "app-icon-light.svg": icon(512, WHITE, INK),
};
for (const [file, svg] of Object.entries(files)) writeFileSync(join(out, file), svg);
writeFileSync(join(root, "src/app/icon.svg"), icon(32));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const page = await browser.newPage({ deviceScaleFactor: 1 });
async function png(svg, size, file) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace(/<svg /, `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: join(out, file), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}
await png(icon(512).replace(/ width="512" height="512"/, ""), 512, "app-icon-512.png");
await png(icon(192).replace(/ width="192" height="192"/, ""), 192, "app-icon-192.png");
await png(icon(180).replace(/ width="180" height="180"/, ""), 180, "apple-touch-icon-180.png");
await png(mark(INK), 256, "mark-256.png");

// One sheet with everything on it, for anyone making a poster or a slide.
await page.setViewportSize({ width: 1200, height: 760 });
const tile = (content, dark = false) => `<div style="display:flex;align-items:center;justify-content:center;border-radius:16px;padding:40px;background:${dark ? INK : "#f7f7f5"}">${content}</div>`;
const sized = (svg, style) => svg.replace(/<svg /, `<svg style="${style}" `);
await page.setContent(`<html><body style="margin:0;padding:40px;background:#fff;font-family:system-ui;display:grid;grid-template-columns:1fr 1fr;gap:20px">
  ${tile(sized(files["logo-black.svg"], "height:64px"))}
  ${tile(sized(files["logo-white.svg"], "height:64px"), true)}
  ${tile(sized(files["stacked-black.svg"], "height:150px"))}
  ${tile(sized(files["stacked-white.svg"], "height:150px"), true)}
  ${tile(`<div style="display:flex;gap:28px;align-items:center">${sized(icon(96), "width:96px;height:96px")}${sized(icon(96, WHITE, INK), "width:96px;height:96px;box-shadow:0 0 0 1px #e4e4e0;border-radius:21px")}${sized(icon(32), "width:32px;height:32px")}${sized(icon(16), "width:16px;height:16px")}</div>`)}
  ${tile(`<div style="display:flex;gap:28px;align-items:center">${sized(mark(WHITE), "width:96px;height:96px")}${sized(mark(WHITE), "width:32px;height:32px")}${sized(mark(WHITE), "width:16px;height:16px")}</div>`, true)}
</body></html>`);
await page.screenshot({ path: join(out, "sheet.png"), fullPage: true });
await browser.close();
console.log(`brand files for ${NAME}: ${readdirSync(out).join(", ")}`);
