/**
 * Packs the snapshot (`pnpm snapshot`) as a zip to hand to someone. Pages opened from disk cannot
 * fetch the files beside them, so each car travels once as its script copy (car-*.b64.js), the text
 * copies are left out to halve the size, and every page is told to use the scripts first, so no
 * page asks for a file the zip does not hold.
 *
 *   node scripts/pack-site.mjs .snapshot pitwall-site.zip
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const from = path.resolve(process.argv[2] ?? ".snapshot");
const to = path.resolve(process.argv[3] ?? "pitwall-site.zip");
const work = fs.mkdtempSync(path.join(os.tmpdir(), "pack-site-"));
const dir = path.join(work, "pitwall-site");
fs.cpSync(from, dir, { recursive: true });
for (const file of fs.readdirSync(dir)) {
  const full = path.join(dir, file);
  if (file.endsWith(".b64.txt")) fs.rmSync(full);
  else if (file.endsWith(".html")) fs.writeFileSync(full, fs.readFileSync(full, "utf8").replace("<head>", "<head><script>window.__PW_SCRIPT_FIRST=1;</script>"));
}
fs.rmSync(to, { force: true });
execFileSync("zip", ["-rq9", to, "pitwall-site"], { cwd: work });
fs.rmSync(work, { recursive: true, force: true });
console.log(`${path.basename(to)}: ${(fs.statSync(to).size / 1e6).toFixed(1)} MB`);
