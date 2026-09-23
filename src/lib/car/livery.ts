import * as THREE from "three";
import type { DecalKey, DecalRegions, RaceCarMaterials } from "@/lib/car/race-car";
import { BODY_SPAN, fromFront } from "@/lib/car/race-dims";
import { MARK, splitName } from "@/lib/brand";
import { messages } from "@/lib/messages";

/**
 * The Falcon 07's livery, painted on a canvas in the browser from its drawings: cobalt bodywork and
 * a white nose cut back towards the floor with an orange pinstripe on its edge; and a sheet of
 * decals for the number (in a roundel on the engine cover, in a black panel on the nose), SubOne as
 * the one name on the car, with the mark on the sidepods and endplates and over an orange line on
 * the engine cover, and a plain orange stripe. Every name on the car is ours: the class's own logo
 * is not ours to put on anything.
 */

export const LIVERY = {
  cobalt: "#1c37ee",
  white: "#f4f4f2",
  ink: "#151515",
  signal: "#ff5a1f",
} as const;

const BODY_W = 2048;
const BODY_H = 1024;
const ATLAS_W = 1024;
const ATLAS_H = 1024;
const X0 = BODY_SPAN.x0;
const X1 = BODY_SPAN.x1;

/** Canvas pixel for a point on the car: x along it in millimetres, v round it from under the floor. */
const px = (x: number) => ((x - X0) / (X1 - X0)) * BODY_W;
const py = (v: number) => (1 - v) * BODY_H;

const smooth = (edge0: number, edge1: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** Where the white nose ends at a point round the section: furthest forward on top, swept back to the floor. */
const noseEdge = (v: number) => {
  const up = v <= 0.5 ? v : 1 - v;
  return fromFront(57 - 10 * smooth(0, 0.5, up));
};

function bodyCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = BODY_W;
  canvas.height = BODY_H;
  const ctx = canvas.getContext("2d")!;

  // Cobalt, a shade deeper low on the flanks so the car reads as rounded before the light does it.
  ctx.fillStyle = LIVERY.cobalt;
  ctx.fillRect(0, 0, BODY_W, BODY_H);
  const shade = ctx.createLinearGradient(0, 0, 0, BODY_H);
  shade.addColorStop(0, "rgba(6,12,60,0.5)");
  shade.addColorStop(0.2, "rgba(6,12,60,0)");
  shade.addColorStop(0.5, "rgba(255,255,255,0.05)");
  shade.addColorStop(0.8, "rgba(6,12,60,0)");
  shade.addColorStop(1, "rgba(6,12,60,0.5)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, BODY_W, BODY_H);

  // The white nose, all the way round, cut back towards the floor.
  const edge: [number, number][] = [];
  for (let i = 0; i <= 160; i += 1) {
    const v = i / 160;
    edge.push([px(noseEdge(v)), py(v)]);
  }
  ctx.beginPath();
  ctx.moveTo(0, py(0));
  for (const [x, y] of edge) ctx.lineTo(x, y);
  ctx.lineTo(0, py(1));
  ctx.closePath();
  ctx.fillStyle = LIVERY.white;
  ctx.fill();

  // An orange pinstripe on the cobalt side of the edge.
  ctx.beginPath();
  edge.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x + 8, y) : ctx.lineTo(x + 8, y)));
  ctx.strokeStyle = LIVERY.signal;
  ctx.lineWidth = 7;
  ctx.lineJoin = "round";
  ctx.stroke();
  return canvas;
}

/** Atlas regions in canvas pixels: [x, y, width, height], each the shape of the decal it carries. */
const REGIONS: Record<DecalKey, [number, number, number, number]> = {
  roundel: [4, 4, 248, 248],
  noseNumber: [260, 4, 200, 242],
  noseMark: [468, 4, 128, 128],
  stripe: [604, 4, 64, 16],
  wordmark: [4, 260, 520, 102],
  wordmarkLine: [4, 372, 560, 110],
  markWordmark: [4, 492, 660, 114],
};

/** The top of the capitals above the baseline, per pixel of type size, for a face. */
function capRatio(ctx: CanvasRenderingContext2D, weight: number, font: string): number {
  ctx.font = `${weight} 100px ${font}`;
  ctx.letterSpacing = "0px";
  return ctx.measureText("SUBONE").actualBoundingBoxAscent / 100 || 0.7;
}

/**
 * SubOne in tracked capitals with its weight split, SUB heavy and ONE light, like the site's
 * wordmark: capitals `cap` pixels tall on `baseline`, from `left` or centred in `width`, smaller if
 * it would not fit. Returns where it ended.
 */
function drawName(ctx: CanvasRenderingContext2D, font: string, left: number, baseline: number, cap: number, width: number, colour: string, centred: boolean): number {
  const [sub, one] = splitName(messages.app.name).map((half) => half.toUpperCase()) as [string, string];
  let size = cap / capRatio(ctx, 800, font);
  const measure = () => {
    ctx.letterSpacing = `${(0.14 * size).toFixed(2)}px`;
    ctx.font = `800 ${size}px ${font}`;
    const heavy = ctx.measureText(sub).width;
    ctx.font = `400 ${size}px ${font}`;
    const light = ctx.measureText(one).width;
    // Letter spacing trails after the last letter; it is not part of the name's width.
    return { heavy, total: heavy + light - 0.14 * size };
  };
  let measured = measure();
  while (measured.total > width && size > 6) {
    size -= 1;
    measured = measure();
  }
  const x = centred ? left + (width - measured.total) / 2 : left;
  ctx.fillStyle = colour;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.letterSpacing = `${(0.14 * size).toFixed(2)}px`;
  ctx.font = `800 ${size}px ${font}`;
  ctx.fillText(sub, x, baseline);
  ctx.font = `400 ${size}px ${font}`;
  ctx.fillText(one, x + measured.heavy, baseline);
  return x + measured.total;
}

/** The mark, `height` pixels tall with its top-left at (left, top); returns its width. */
function drawMark(ctx: CanvasRenderingContext2D, left: number, top: number, height: number, colour: string): number {
  // The mark's shapes fill x 2.5–29 and y 4–28 of its 32-unit grid.
  const scale = height / 24;
  ctx.save();
  ctx.translate(left - 2.5 * scale, top - 4 * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = colour;
  ctx.fill(new Path2D(MARK), "evenodd");
  ctx.restore();
  return 26.5 * scale;
}

/** The car's number, set in the mono face and centred on a point, `height` pixels tall. */
function drawNumber(ctx: CanvasRenderingContext2D, mono: string, cx: number, cy: number, height: number, colour: string) {
  ctx.letterSpacing = "0px";
  ctx.font = `600 100px ${mono}`;
  const ratio = ctx.measureText("07").actualBoundingBoxAscent / 100 || 0.72;
  ctx.font = `600 ${height / ratio}px ${mono}`;
  ctx.fillStyle = colour;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("07", cx, cy + height / 2);
}

function atlasCanvas(font: string, mono: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS_W;
  canvas.height = ATLAS_H;
  const ctx = canvas.getContext("2d")!;

  // The number roundel: an orange ring round a white disc, the number in ink.
  {
    const [x, y, w] = REGIONS.roundel;
    const cx = x + w / 2;
    const cy = y + w / 2;
    const r = w / 2 - 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = LIVERY.signal;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
    ctx.fillStyle = LIVERY.white;
    ctx.fill();
    drawNumber(ctx, mono, cx, cy, r * 0.62, LIVERY.ink);
  }

  // The nose number: white on a black panel with rounded corners.
  {
    const [x, y, w, h] = REGIONS.noseNumber;
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 26);
    ctx.fillStyle = LIVERY.ink;
    ctx.fill();
    drawNumber(ctx, mono, x + w / 2, y + h / 2, h * 0.46, LIVERY.white);
  }

  // The mark on the white nose, in ink.
  {
    const [x, y, w, h] = REGIONS.noseMark;
    const height = h * 0.8;
    const width = (26.5 / 24) * height;
    drawMark(ctx, x + (w - width) / 2, y + (h - height) / 2, height, LIVERY.ink);
  }

  // A plain orange stripe, stretched to whatever length it is laid at.
  {
    const [x, y, w, h] = REGIONS.stripe;
    ctx.fillStyle = LIVERY.signal;
    ctx.fillRect(x, y, w, h);
  }

  // The name alone: along the sidepod tops, the front endplates and the top of the rear wing.
  {
    const [x, y, w, h] = REGIONS.wordmark;
    drawName(ctx, font, x + 6, y + h * 0.86, h * 0.72, w - 12, LIVERY.white, true);
  }

  // The name over an orange line wider than it: the engine cover.
  {
    const [x, y, w] = REGIONS.wordmarkLine;
    drawName(ctx, font, x + 70, y + 72, 60, w - 140, LIVERY.white, true);
    ctx.fillStyle = LIVERY.signal;
    ctx.fillRect(x + 4, y + 88, w - 8, 10);
  }

  // The mark and the name, the mark the taller: the sidepods and the rear endplates.
  {
    const [x, y, w, h] = REGIONS.markWordmark;
    const markHeight = h - 6;
    const markWidth = drawMark(ctx, x + 3, y + 3, markHeight, LIVERY.white);
    const cap = markHeight * 0.6;
    const left = x + 3 + markWidth + markHeight * 0.3;
    drawName(ctx, font, left, y + 3 + markHeight / 2 + cap / 2, cap, x + w - 6 - left, LIVERY.white, false);
  }
  return canvas;
}

/** A two-by-two twill weave, the pattern carbon fibre shows under a clear coat: quiet, so it reads as a sheen up close and as black from across a room. */
function carbonCanvas(): HTMLCanvasElement {
  const size = 256;
  const tile = 16;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#101216";
  ctx.fillRect(0, 0, size, size);
  for (let row = 0; row < size / tile; row += 1) {
    for (let col = 0; col < size / tile; col += 1) {
      const across = (row + col) % 4 < 2;
      const gradient = across ? ctx.createLinearGradient(col * tile, 0, (col + 1) * tile, 0) : ctx.createLinearGradient(0, row * tile, 0, (row + 1) * tile);
      gradient.addColorStop(0, "#121418");
      gradient.addColorStop(0.5, "#1f2228");
      gradient.addColorStop(1, "#111317");
      ctx.fillStyle = gradient;
      ctx.fillRect(col * tile + 1, row * tile + 1, tile - 2, tile - 2);
    }
  }
  return canvas;
}

function texture(canvas: HTMLCanvasElement, repeat?: number, opaque = true): THREE.CanvasTexture {
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  // What an export writes it as: a photo format where nothing is see-through, PNG for the decals.
  if (opaque) map.userData.mimeType = "image/jpeg";
  if (repeat) {
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeat, repeat);
  }
  return map;
}

/** The font the page is set in, so the decals match the site's own type. */
export function pageFont(): string {
  const family = getComputedStyle(document.body).fontFamily;
  return family && family !== "serif" ? family : "system-ui, sans-serif";
}

/** The page's mono face, which sets every number on the site, for the car's number. */
export function pageMonoFont(): string {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim();
  return family || "ui-monospace, monospace";
}

/**
 * The finished look: every material the car needs, the livery and decals painted, and where each
 * decal sits on its sheet. Waits for the page's fonts first, or the decals set in a fallback face.
 */
export async function paintRaceCar(font = pageFont(), mono = pageMonoFont()): Promise<{ materials: RaceCarMaterials; regions: DecalRegions; dispose: () => void }> {
  try {
    await Promise.all([document.fonts.load(`800 84px ${font}`), document.fonts.load(`400 84px ${font}`), document.fonts.load(`600 120px ${mono}`)]);
  } catch {
    // A missing face only means a fallback; the car still paints.
  }
  const body = texture(bodyCanvas());
  const atlas = texture(atlasCanvas(font, mono), undefined, false);
  const carbon = texture(carbonCanvas(), 0.08);

  const physical = (name: string, parameters: THREE.MeshPhysicalMaterialParameters) => Object.assign(new THREE.MeshPhysicalMaterial(parameters), { name });
  const standard = (name: string, parameters: THREE.MeshStandardMaterialParameters) => Object.assign(new THREE.MeshStandardMaterial(parameters), { name });
  const materials: RaceCarMaterials = {
    paint: physical("paint", { map: body, roughness: 0.3, metalness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05 }),
    decals: physical("decals", { map: atlas, transparent: true, alphaTest: 0.04, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.3, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
    carbon: physical("carbon", { map: carbon, roughness: 0.4, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
    rubber: physical("rubber", { color: 0x141518, roughness: 0.62, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: 0x3a3f4a }),
    rim: physical("rim", { color: 0x1d1f24, roughness: 0.32, metalness: 0.45, clearcoat: 0.9, clearcoatRoughness: 0.08 }),
    accent: physical("accent", { color: LIVERY.signal, roughness: 0.34, metalness: 0.05, clearcoat: 0.8 }),
    chrome: standard("chrome", { color: 0xcfd3d9, metalness: 1, roughness: 0.22 }),
    steel: standard("steel", { color: 0xc3c8cf, metalness: 1, roughness: 0.28 }),
    helmet: physical("helmet", { color: 0xf5f5f3, roughness: 0.24, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05 }),
    visor: physical("visor", { color: 0x0b0d14, roughness: 0.05, metalness: 0.4, clearcoat: 1, iridescence: 0.85, iridescenceIOR: 1.6, iridescenceThicknessRange: [250, 700] }),
    canister: standard("canister", { color: 0xd4b06a, metalness: 1, roughness: 0.3 }),
    bore: standard("bore", { color: 0x08090b, roughness: 0.95, metalness: 0 }),
  };
  const regions = Object.fromEntries(
    (Object.entries(REGIONS) as [DecalKey, [number, number, number, number]][]).map(([key, [x, y, w, h]]) => [key, [x / ATLAS_W, 1 - (y + h) / ATLAS_H, (x + w) / ATLAS_W, 1 - y / ATLAS_H]]),
  ) as DecalRegions;
  return {
    materials,
    regions,
    dispose: () => {
      for (const map of [body, atlas, carbon]) map.dispose();
      for (const material of Object.values(materials)) material?.dispose();
    },
  };
}
