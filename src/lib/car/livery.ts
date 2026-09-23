import * as THREE from "three";
import type { DecalKey, DecalRegions, RaceCarMaterials } from "@/lib/car/race-car";
import { BODY_SPAN } from "@/lib/car/race-dims";
import { MARK, splitName } from "@/lib/brand";
import { messages } from "@/lib/messages";

/**
 * The sample team's livery, painted on a canvas in the browser: cobalt bodywork, an ice-white nose
 * cut back at an angle with an orange pinstripe on its edge, a carbon underside and a black band
 * round the tail; and a sheet of decals for the number, the team, two of its sponsors and the
 * product's own mark. Every name on the car is the sample team's or ours: the class's own logo is
 * not ours to put on anything.
 */

export const LIVERY = {
  cobalt: "#1c37ee",
  cobaltDeep: "#122697",
  ice: "#eef1f6",
  ink: "#0f1115",
  signal: "#ff5a1f",
} as const;

const BODY_W = 2048;
const BODY_H = 1024;
const ATLAS_W = 1024;
const ATLAS_H = 512;
const X0 = BODY_SPAN.x0;
const X1 = BODY_SPAN.x1;

/** Canvas pixel for a point on the car: x along it in millimetres, v round it from under the floor. */
const px = (x: number) => ((x - X0) / (X1 - X0)) * BODY_W;
const py = (v: number) => (1 - v) * BODY_H;

const smooth = (edge0: number, edge1: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** Where the white nose ends, at a point round the section: swept back towards the top. */
const noseEdge = (v: number) => {
  const side = v <= 0.5 ? v : 1 - v;
  return -38 - 21 * smooth(0.085, 0.5, side);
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
  shade.addColorStop(0, "rgba(6,12,60,0.55)");
  shade.addColorStop(0.2, "rgba(6,12,60,0)");
  shade.addColorStop(0.5, "rgba(255,255,255,0.05)");
  shade.addColorStop(0.8, "rgba(6,12,60,0)");
  shade.addColorStop(1, "rgba(6,12,60,0.55)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, BODY_W, BODY_H);

  // The ice-white nose, swept back towards the top.
  const edge: [number, number][] = [];
  for (let i = 0; i <= 120; i += 1) {
    const v = 0.085 + (0.83 * i) / 120;
    edge.push([px(noseEdge(v)), py(v)]);
  }
  ctx.beginPath();
  ctx.moveTo(px(X0), py(0.085));
  for (const [x, y] of edge) ctx.lineTo(x, y);
  ctx.lineTo(px(X0), py(0.915));
  ctx.closePath();
  ctx.fillStyle = LIVERY.ice;
  ctx.fill();

  // A pinstripe one and a half millimetres behind the white, following it.
  ctx.beginPath();
  edge.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x + 15, y) : ctx.lineTo(x + 15, y)));
  ctx.strokeStyle = LIVERY.signal;
  ctx.lineWidth = 11;
  ctx.lineJoin = "round";
  ctx.stroke();

  // A fine white line along the spine, from the nose to the foot of the fin.
  ctx.fillStyle = LIVERY.ice;
  ctx.fillRect(px(noseEdge(0.5)), py(0.5) - 7, px(36) - px(noseEdge(0.5)), 14);

  // The tail: a black band round the back of the chamber with an orange line leading into it.
  ctx.fillStyle = LIVERY.ink;
  ctx.fillRect(px(97.4), 0, BODY_W - px(97.4), BODY_H);
  ctx.fillStyle = LIVERY.signal;
  ctx.fillRect(px(96.0), 0, px(97.0) - px(96.0), BODY_H);

  // The floor: carbon black under the car, blended up into the flanks.
  const floor = (from: number, to: number) => {
    const gradient = ctx.createLinearGradient(0, py(from), 0, py(to));
    gradient.addColorStop(0, "rgba(15,17,21,1)");
    gradient.addColorStop(1, "rgba(15,17,21,0)");
    return gradient;
  };
  ctx.fillStyle = floor(0.05, 0.1);
  ctx.fillRect(0, py(0.1), BODY_W, py(0) - py(0.1));
  ctx.fillStyle = LIVERY.ink;
  ctx.fillRect(0, py(0.05), BODY_W, py(0) - py(0.05));
  ctx.fillStyle = floor(0.95, 0.9);
  ctx.fillRect(0, py(1), BODY_W, py(0.9) - py(1));
  ctx.fillStyle = LIVERY.ink;
  ctx.fillRect(0, py(1), BODY_W, py(0.95) - py(1));
  return canvas;
}

/** Atlas regions in canvas pixels: [x, y, width, height], each the shape of the decal it carries. */
const REGIONS: Record<DecalKey, [number, number, number, number]> = {
  number: [4, 4, 248, 248],
  team: [260, 4, 512, 111],
  sponsorPod: [260, 128, 400, 96],
  sponsorNose: [260, 236, 386, 80],
  mark: [4, 272, 380, 144],
};

/** Sets the largest font up to `size` at which `text` fits in `width`, letter spacing included. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, font: string, spacing: number, width: number) {
  for (let px = size; px > 8; px -= 1) {
    ctx.font = `${weight} ${px}px ${font}`;
    ctx.letterSpacing = `${Math.round((spacing * px) / size)}px`;
    if (ctx.measureText(text).width <= width) return px;
  }
  return 8;
}

function atlasCanvas(font: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS_W;
  canvas.height = ATLAS_H;
  const ctx = canvas.getContext("2d")!;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  // The number: a white roundel with an orange ring, the digits in ink.
  {
    const [x, y, w, h] = REGIONS.number;
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, w / 2 - 4, 0, Math.PI * 2);
    ctx.fillStyle = LIVERY.ice;
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.strokeStyle = LIVERY.signal;
    ctx.beginPath();
    ctx.arc(cx, cy, w / 2 - 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = LIVERY.ink;
    ctx.font = `800 128px ${font}`;
    ctx.save();
    ctx.translate(cx, cy + 6);
    ctx.transform(1, 0, -0.14, 1, 0, 0);
    ctx.fillText("07", 0, 0);
    ctx.restore();
  }

  // The team: two orange chevrons and the name, leaning forward.
  {
    const [x, y, w, h] = REGIONS.team;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.transform(1, 0, -0.22, 1, 0, 0);
    ctx.fillStyle = LIVERY.signal;
    for (const offset of [-218, -192]) {
      ctx.beginPath();
      ctx.moveTo(offset, -30);
      ctx.lineTo(offset + 16, -30);
      ctx.lineTo(offset + 34, 0);
      ctx.lineTo(offset + 16, 30);
      ctx.lineTo(offset, 30);
      ctx.lineTo(offset + 18, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = LIVERY.ice;
    fitFont(ctx, "FALCON", 800, 84, font, 6, w - 150);
    ctx.fillText("FALCON", 34, 4);
    ctx.restore();
  }

  // Sponsors: spaced capitals, white on the cobalt, cobalt on the white nose.
  const sponsor = (key: DecalKey, text: string, colour: string, size: number) => {
    const [x, y, w, h] = REGIONS[key];
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.fillStyle = colour;
    const px = fitFont(ctx, text, 700, size, font, 10, w - 36);
    // Letter spacing trails after the last letter; nudge right by half of it to stay centred.
    ctx.fillText(text, (5 * px) / size, -4);
    ctx.fillRect(-w / 2 + 18, h / 2 - 14, w - 36, 5);
    ctx.restore();
  };
  sponsor("sponsorPod", "NORTHGATE", LIVERY.ice, 62);
  sponsor("sponsorNose", "HARBOUR PRINT", LIVERY.cobalt, 50);

  // The product's own mark on the top of the chamber: less than one, and the name with its weight split.
  {
    const [x, y, , h] = REGIONS.mark;
    ctx.save();
    ctx.translate(x + 24, y + h / 2 - 48);
    ctx.scale(3, 3);
    ctx.fillStyle = LIVERY.ice;
    ctx.fill(new Path2D(MARK), "evenodd");
    ctx.restore();
    ctx.fillStyle = LIVERY.ice;
    ctx.textAlign = "left";
    const [sub, one] = splitName(messages.app.name).map((half) => half.toUpperCase());
    const room = 380 - 134 - 12;
    // One size for both halves: the largest at which the heavy half and the light half fit together.
    let px = 66;
    for (; px > 8; px -= 1) {
      ctx.letterSpacing = `${Math.round((8 * px) / 66)}px`;
      ctx.font = `800 ${px}px ${font}`;
      const heavy = ctx.measureText(sub!).width;
      ctx.font = `400 ${px}px ${font}`;
      if (heavy + ctx.measureText(one!).width <= room) break;
    }
    ctx.font = `800 ${px}px ${font}`;
    const heavy = ctx.measureText(sub!).width;
    ctx.fillText(sub!, x + 134, y + h / 2 + 4);
    ctx.font = `400 ${px}px ${font}`;
    ctx.fillText(one!, x + 134 + heavy, y + h / 2 + 4);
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

/**
 * The finished look: every material the car needs, the livery and decals painted, and where each
 * decal sits on its sheet. Wait for the page's fonts first, or the decals set in a fallback face.
 */
export async function paintRaceCar(font = pageFont()): Promise<{ materials: RaceCarMaterials; regions: DecalRegions; dispose: () => void }> {
  try {
    await Promise.all([document.fonts.load(`800 84px ${font}`), document.fonts.load(`700 58px ${font}`)]);
  } catch {
    // A missing face only means a fallback; the car still paints.
  }
  const body = texture(bodyCanvas());
  const atlas = texture(atlasCanvas(font), undefined, false);
  const carbon = texture(carbonCanvas(), 0.08);

  const physical = (name: string, parameters: THREE.MeshPhysicalMaterialParameters) => Object.assign(new THREE.MeshPhysicalMaterial(parameters), { name });
  const standard = (name: string, parameters: THREE.MeshStandardMaterialParameters) => Object.assign(new THREE.MeshStandardMaterial(parameters), { name });
  const materials: RaceCarMaterials = {
    paint: physical("paint", { map: body, roughness: 0.3, metalness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05 }),
    decals: physical("decals", { map: atlas, transparent: true, alphaTest: 0.04, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.3, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
    carbon: physical("carbon", { map: carbon, roughness: 0.4, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
    rubber: physical("rubber", { color: 0x141518, roughness: 0.62, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: 0x3a3f4a }),
    rim: physical("rim", { color: 0x23262d, roughness: 0.32, metalness: 0.45, clearcoat: 0.9, clearcoatRoughness: 0.08 }),
    accent: physical("accent", { color: LIVERY.signal, roughness: 0.34, metalness: 0.05, clearcoat: 0.8 }),
    chrome: standard("chrome", { color: 0xcfd3d9, metalness: 1, roughness: 0.22 }),
    steel: standard("steel", { color: 0xc3c8cf, metalness: 1, roughness: 0.28 }),
    helmet: physical("helmet", { color: 0xf5f6f8, roughness: 0.24, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05 }),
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
