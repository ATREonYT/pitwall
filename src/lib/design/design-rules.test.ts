import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Mechanical checks for CLAUDE.md rule 4 and DESIGN.md §3 and §7: only DESIGN.md tokens,
 * radius 4px max, no shadows, no gradients, no emoji. The rules live in docs; this test
 * keeps the source honest.
 */
const ROOT = process.cwd();
const SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".css", ".json"]);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (SOURCE_EXTENSIONS.has(extname(path))) out.push(path);
  }
  return out;
}

const sourceFiles = walk(join(ROOT, "src")).filter((file) => !/\.test\.tsx?$/.test(file));
const read = (file: string) => ({ file: relative(ROOT, file), text: readFileSync(file, "utf8") });

const DEFAULT_PALETTE =
  /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|caret|decoration|divide|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(?:-\d{2,3})?\b/;
const RAW_HEX_CLASS = /\[#[0-9a-fA-F]{3,8}\]/;
const LARGE_RADIUS = /\brounded(?:-[trbl]{1,2})?-(?:lg|xl|2xl|3xl|4xl)\b/;
const SHADOW = /\b(?:inset-)?shadow-(?!none\b)[a-z0-9-]+/;
const GRADIENT = /\bbg-(?:linear|radial|conic|gradient)/;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe("design rules", () => {
  it("has source files to check", () => {
    expect(sourceFiles.length).toBeGreaterThan(5);
  });

  it("uses DESIGN.md tokens only, never Tailwind's default palette or raw hex classes", () => {
    for (const { file, text } of sourceFiles.map(read)) {
      expect(text, file).not.toMatch(DEFAULT_PALETTE);
      expect(text, file).not.toMatch(RAW_HEX_CLASS);
    }
  });

  it("keeps radii at 4px max, with no shadows and no gradients", () => {
    for (const { file, text } of sourceFiles.map(read)) {
      expect(text, file).not.toMatch(LARGE_RADIUS);
      expect(text, file).not.toMatch(SHADOW);
      expect(text, file).not.toMatch(GRADIENT);
    }
  });

  it("has no emoji in UI strings or markup", () => {
    for (const { file, text } of sourceFiles.map(read)) {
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
