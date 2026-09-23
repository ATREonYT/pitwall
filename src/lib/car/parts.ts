import { messages } from "@/lib/messages";
import type { BuildPart, PartKind } from "@/lib/season/types";

const t = messages.screens.car.viewer.parts;

export type PartGroup = "aero" | "body" | "running" | "ballast" | "fixings" | "other";

export interface PartInfo {
  /** The node name as it came out of CAD. */
  node: string;
  /** What to call it on screen. */
  name: string;
  group: PartGroup;
  /** One sentence on what the part is for. */
  role: string;
  /**
   * Sits inside or under the bodywork: the cartridge housing, ballast, axles, tether guides and
   * fixings. The outside view hides these so the car reads as a car first; the inside view turns
   * the bodywork glassy so they show through.
   */
  internal: boolean;
}

interface Pattern {
  match: RegExp;
  key: keyof typeof t.known;
  group: PartGroup;
  internal?: boolean;
}

/**
 * How a node name from Fusion, Blender or a mesh export becomes a part we can talk about. The
 * patterns are deliberately loose, because every team names things differently: "FrontWing",
 * "front_wing_01", "WING-F" and "wing.front" all land in the same place.
 */
const PATTERNS: Pattern[] = [
  { match: /(front|fwd|f)[\W_]*wing|wing[\W_]*(front|f)\b/i, key: "frontWing", group: "aero" },
  { match: /(rear|back|r)[\W_]*wing|wing[\W_]*(rear|r)\b/i, key: "rearWing", group: "aero" },
  { match: /shroud|cowl|fairing/i, key: "shroud", group: "aero" },
  { match: /pod|sidepod|side[\W_]*pod/i, key: "pod", group: "aero" },
  { match: /diffuser|floor|plank|undertray/i, key: "diffuser", group: "aero" },
  { match: /nose|tip/i, key: "nose", group: "aero" },
  { match: /wheel|tyre|tire/i, key: "wheel", group: "running" },
  { match: /axle|bearing|hub/i, key: "axle", group: "running", internal: true },
  { match: /cartridge|canister|co2|chamber|housing/i, key: "cartridge", group: "body", internal: true },
  { match: /tether|guide|eyelet|line/i, key: "tether", group: "fixings", internal: true },
  { match: /halo/i, key: "halo", group: "body" },
  { match: /helmet|driver/i, key: "helmet", group: "body" },
  { match: /ballast|weight|mass/i, key: "ballast", group: "ballast", internal: true },
  { match: /body|chassis|block|hull|main/i, key: "body", group: "body" },
  { match: /wing|aero|spoiler|diffuser|vane/i, key: "aeroOther", group: "aero" },
  { match: /screw|bolt|pin|clip|mount|bracket/i, key: "fixing", group: "fixings", internal: true },
];

/** "front_wing_01" becomes "Front wing 01": a readable fallback for a part we do not recognise. */
export function humanise(node: string): string {
  const words = node
    .replace(/[_.-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  if (!words) return node;
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** What we know about a node, whether or not we recognise the name. */
export function describePart(node: string): PartInfo {
  const pattern = PATTERNS.find((entry) => entry.match.test(node));
  if (!pattern) return { node, name: humanise(node), group: "other", role: t.unknownRole, internal: false };
  const known = t.known[pattern.key];
  // A team's own name is more use than ours, so keep theirs and lend it our sentence.
  return { node, name: humanise(node), group: pattern.group, role: known.role, internal: pattern.internal === true };
}

export const GROUP_ORDER: PartGroup[] = ["aero", "body", "running", "ballast", "fixings", "other"];


/**
 * The build list's kinds a mesh can belong to, most specific first: a nose that is machined with
 * the body is the body on the build list, a wheel mesh is one of the "Wheels".
 */
const BUILD_KINDS: Record<keyof typeof t.known, PartKind[]> = {
  frontWing: ["frontWing"],
  rearWing: ["rearWing"],
  shroud: ["pods", "body"],
  nose: ["nose", "body"],
  wheel: ["wheels"],
  axle: ["axles"],
  cartridge: ["body"],
  tether: ["tether"],
  ballast: ["body"],
  body: ["body"],
  aeroOther: ["other"],
  fixing: ["other"],
  pod: ["pods", "body"],
  diffuser: ["body"],
  halo: ["halo"],
  helmet: ["helmet"],
};

/** The kind of build part a mesh is, for adding it to the build list when it is not there yet. */
export function buildKindFor(node: string): PartKind {
  const pattern = PATTERNS.find((entry) => entry.match.test(node));
  return pattern ? (BUILD_KINDS[pattern.key][0] ?? "other") : "other";
}

/** The part on the build list a mesh belongs to, if there is one. */
export function buildPartFor(node: string, parts: BuildPart[]): BuildPart | null {
  const pattern = PATTERNS.find((entry) => entry.match.test(node));
  if (!pattern) return null;
  for (const kind of BUILD_KINDS[pattern.key]) {
    const part = parts.find((entry) => entry.kind === kind);
    if (part) return part;
  }
  return null;
}
