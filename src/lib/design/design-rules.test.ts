import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Mechanical checks for the design rules that survived the move to templates (docs/DECISIONS.md,
 * 2026-09-16): our own code uses the theme's semantic colours rather than Tailwind's raw palette,
 * no emoji appears in UI strings or markup, and every DESIGN.md colour is defined in globals.css.
 * Vendored template code (src/components/ui, src/components/marketing/ui) is exempt from the
 * palette check because the templates use raw palette utilities internally.
 */
const ROOT = process.cwd();
const SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".css", ".json"]);
const VENDORED = [join(ROOT, "src/components/ui"), join(ROOT, "src/components/marketing/ui"), join(ROOT, "src/hooks")];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (SOURCE_EXTENSIONS.has(extname(path))) out.push(path);
  }
  return out;
}

const allFiles = walk(join(ROOT, "src")).filter((file) => !/\.test\.tsx?$/.test(file));
const ownFiles = allFiles.filter((file) => !VENDORED.some((dir) => file.startsWith(dir)));
const read = (file: string) => ({ file: relative(ROOT, file), text: readFileSync(file, "utf8") });

const DEFAULT_PALETTE =
  /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|caret|decoration|divide|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/;
const RAW_HEX_CLASS = /\[#[0-9a-fA-F]{3,8}\]/;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe("design rules", () => {
  it("has source files to check", () => {
    expect(ownFiles.length).toBeGreaterThan(5);
  });

  it("uses the theme's semantic colours in our own code, never Tailwind's raw palette or hex classes", () => {
    for (const { file, text } of ownFiles.map(read)) {
      expect(text, file).not.toMatch(DEFAULT_PALETTE);
      expect(text, file).not.toMatch(RAW_HEX_CLASS);
    }
  });

  it("has no emoji in UI strings or markup", () => {
    for (const { file, text } of allFiles.map(read)) {
      expect(text, file).not.toMatch(EMOJI);
    }
  });

  it("defines every DESIGN.md colour in globals.css", () => {
    const design = readFileSync(join(ROOT, "docs/DESIGN.md"), "utf8");
    const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8").toLowerCase();
    const colours = [...new Set(design.match(/#[0-9a-fA-F]{6}\b/g) ?? [])];
    expect(colours.length).toBeGreaterThan(10);
    for (const colour of colours) {
      expect(css, colour).toContain(colour.toLowerCase());
    }
  });
});
