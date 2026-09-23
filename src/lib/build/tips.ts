import type { BuildPart, BuildStage, PartKind } from "@/lib/season/types";

/**
 * Short, practical tips for building a car of this class, shown when they are useful: on a part at
 * the stage it is at, or when the team's own numbers point at something (too heavy, runs that
 * wander, a starter who could be quicker). The words live in en.json under `tips`; this is where
 * each tip applies and, where there is a neutral one, a source to read more.
 *
 * Drawn from the research in docs/research/build.md. Rule values differ between classes and
 * years, so no tip quotes one: the tips that touch the rules say to check your own class.
 */

export type TipArea = "mass" | "aero" | "wheels" | "making" | "finish" | "assembly" | "testing" | "start" | "safety";

/** Things the team's numbers can show, which bring the tips about them forward. */
export type TipTrigger = "overMass" | "looseRuns" | "slowStart" | "printing" | "machining";

export interface Tip {
  id: string;
  area: TipArea;
  /** The parts it is about; "any" for the whole car. */
  kinds: readonly PartKind[] | "any";
  /** The stages it is useful at; "any" when it always is. */
  stages: readonly BuildStage[] | "any";
  triggers?: readonly TipTrigger[];
  /** Somewhere to read more, when there is a neutral source. */
  source?: string;
}

const PRINTED: readonly PartKind[] = ["frontWing", "rearWing", "wheels", "halo", "helmet", "pods"];
const WINGS: readonly PartKind[] = ["frontWing", "rearWing"];

export const TIPS: readonly Tip[] = [
  // Mass
  { id: "massBudget", area: "mass", kinds: "any", stages: ["cad", "check", "make", "finish", "fit"] },
  { id: "massWorth", area: "mass", kinds: ["body", "nose"], stages: ["design", "cad"], triggers: ["overMass"] },
  { id: "massMargin", area: "mass", kinds: "any", stages: ["check", "fit", "test"], triggers: ["overMass"] },
  { id: "massRim", area: "mass", kinds: ["wheels"], stages: ["design", "cad"] },
  { id: "massCarried", area: "mass", kinds: ["halo", "helmet", "tether", "livery"], stages: ["design", "cad"] },
  { id: "massPaint", area: "mass", kinds: ["livery", "body"], stages: ["finish"], triggers: ["overMass"] },
  // Aerodynamics
  { id: "aeroFrontal", area: "aero", kinds: ["body", "nose", "wheels", "pods"], stages: ["design", "cad"] },
  { id: "aeroSanity", area: "aero", kinds: ["body", "nose"], stages: ["cad", "check"], source: "https://engrxiv.org/preprint/view/5100/version/6837" },
  { id: "aeroForce", area: "aero", kinds: ["body", "nose"], stages: ["cad"] },
  { id: "aeroOneChange", area: "aero", kinds: ["body", "nose", "frontWing", "rearWing", "pods"], stages: ["cad"], source: "https://www.simscale.com/docs/tutorials/aerodynamic-simulation-vehicle/" },
  { id: "aeroWheels", area: "aero", kinds: ["wheels", "pods"], stages: ["design", "cad"] },
  { id: "aeroStiff", area: "aero", kinds: WINGS, stages: ["cad", "make", "test"] },
  { id: "aeroConfirm", area: "aero", kinds: ["body", "nose", "frontWing", "rearWing"], stages: ["check", "test"] },
  // Wheels, bearings and friction
  { id: "wheelSpin", area: "wheels", kinds: ["wheels"], stages: ["make", "finish", "fit", "test"], triggers: ["looseRuns"] },
  { id: "wheelSeat", area: "wheels", kinds: ["wheels"], stages: ["cad", "make"] },
  { id: "wheelBearings", area: "wheels", kinds: ["axles"], stages: ["make", "fit"], source: "https://www.instructables.com/How-To-PROPERLY-Clean-Your-Bearings/" },
  { id: "wheelAlign", area: "wheels", kinds: ["body", "axles", "pods"], stages: ["cad", "check"], triggers: ["looseRuns"] },
  { id: "wheelContact", area: "wheels", kinds: "any", stages: ["test"], triggers: ["looseRuns"] },
  { id: "wheelGuides", area: "wheels", kinds: ["tether"], stages: ["design", "check", "fit"] },
  { id: "wheelSecure", area: "wheels", kinds: ["wheels"], stages: ["fit", "test"] },
  { id: "wheelSize", area: "wheels", kinds: ["wheels"], stages: ["design"] },
  { id: "wheelRound", area: "wheels", kinds: ["wheels"], stages: ["design", "make"], source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12473876/" },
  // Making
  { id: "makeCutter", area: "making", kinds: ["body", "nose"], stages: ["cad"] },
  { id: "makeTwoSides", area: "making", kinds: ["body", "nose"], stages: ["cad", "check"] },
  { id: "makeTestCut", area: "making", kinds: ["body"], stages: ["check", "make"], triggers: ["machining"] },
  { id: "makeBook", area: "making", kinds: ["body"], stages: ["check"], triggers: ["machining"] },
  { id: "makeCure", area: "making", kinds: PRINTED, stages: ["make"], triggers: ["printing"], source: "https://formlabs.com/eu/blog/introduction-post-curing-sla-3d-prints/" },
  { id: "makeSupports", area: "making", kinds: ["frontWing", "rearWing", "wheels"], stages: ["make"], triggers: ["printing"], source: "https://formlabs.com/support/Model-Orientation/" },
  { id: "makeLayers", area: "making", kinds: WINGS, stages: ["cad", "make"], source: "https://www.hubs.com/knowledge-base/how-does-part-orientation-affect-3d-print/" },
  { id: "makeEdges", area: "making", kinds: WINGS, stages: ["cad"], source: "https://archive-media.formlabs.com/upload/formlabs-design-guide.pdf" },
  { id: "makeTough", area: "making", kinds: ["frontWing", "rearWing", "pods", "halo"], stages: ["design", "make"], source: "https://www.hubs.com/knowledge-base/sla-3d-printing-materials-compared/" },
  // Finish
  { id: "finishDry", area: "finish", kinds: ["body"], stages: ["finish"] },
  { id: "finishMeasure", area: "finish", kinds: ["body", "nose", "frontWing", "rearWing"], stages: ["finish"] },
  { id: "finishMask", area: "finish", kinds: ["body", "livery"], stages: ["finish"] },
  { id: "finishCoats", area: "finish", kinds: ["body", "livery", "helmet"], stages: ["finish"], source: "https://refinishgo.com/blogs/pro-tips/understanding-flash-times-between-coats" },
  { id: "finishDecals", area: "finish", kinds: ["livery"], stages: ["finish", "fit"] },
  // Assembly and scrutineering
  { id: "fitHalo", area: "assembly", kinds: ["halo"], stages: ["fit"] },
  { id: "fitGuides", area: "assembly", kinds: ["tether"], stages: ["fit", "test"] },
  { id: "fitHomeCheck", area: "assembly", kinds: "any", stages: ["test"] },
  { id: "fitSpares", area: "assembly", kinds: ["frontWing", "rearWing", "wheels", "tether"], stages: ["test"] },
  // Testing and the start
  { id: "testLog", area: "testing", kinds: "any", stages: ["test"] },
  { id: "testFive", area: "testing", kinds: "any", stages: ["test"], triggers: ["looseRuns"] },
  { id: "testCartridges", area: "testing", kinds: "any", stages: ["test"], triggers: ["looseRuns"] },
  { id: "testSpread", area: "testing", kinds: "any", stages: ["test"], triggers: ["looseRuns"] },
  { id: "startSame", area: "start", kinds: "any", stages: ["test"], triggers: ["looseRuns"] },
  { id: "startPractise", area: "start", kinds: "any", stages: ["test"], triggers: ["slowStart"] },
  { id: "safety", area: "safety", kinds: "any", stages: ["make", "finish", "test"] },
];

const byId = new Map(TIPS.map((tip) => [tip.id, tip]));
export const tipById = (id: string) => byId.get(id);

const coversKind = (tip: Tip, kind: PartKind) => tip.kinds === "any" || tip.kinds.includes(kind);
const coversStage = (tip: Tip, stage: BuildStage) => tip.stages === "any" || tip.stages.includes(stage);

/**
 * The tips worth reading for a part where it is now: the ones about this kind of part at this
 * stage first, then the ones about the whole car at this stage. Things the part is waiting on
 * (a print curing, a machine slot) bring their tips forward.
 */
export function tipsForPart(part: Pick<BuildPart, "kind" | "stage" | "waiting" | "done">, limit = 3): Tip[] {
  if (part.done) return [];
  const waitingOn: TipTrigger | null = part.waiting?.on === "print" ? "printing" : part.waiting?.on === "machine" ? "machining" : null;
  const specific = TIPS.filter((tip) => tip.kinds !== "any" && coversKind(tip, part.kind) && coversStage(tip, part.stage));
  const general = TIPS.filter((tip) => tip.kinds === "any" && coversStage(tip, part.stage));
  const ranked = [...specific, ...general].sort((a, b) => Number(Boolean(waitingOn && b.triggers?.includes(waitingOn))) - Number(Boolean(waitingOn && a.triggers?.includes(waitingOn))));
  return ranked.slice(0, limit);
}

/**
 * Tips the team's numbers call for: the first tip for each trigger, then the second for each, so
 * every thing the numbers show gets one before any gets two.
 */
export function tipsForTriggers(triggers: readonly TipTrigger[], limit = 3): Tip[] {
  const lists = triggers.map((trigger) => TIPS.filter((tip) => tip.triggers?.includes(trigger)));
  const out: Tip[] = [];
  for (let round = 0; out.length < limit && lists.some((list) => list.length > round); round += 1) {
    for (const list of lists) {
      const tip = list[round];
      if (tip && !out.includes(tip) && out.length < limit) out.push(tip);
    }
  }
  return out;
}

/**
 * One tip for today: about the part this person has that is furthest behind, turning over day by
 * day so the same one does not sit there all week. Nothing when they have no parts.
 */
export function tipOfTheDay(parts: Pick<BuildPart, "kind" | "stage" | "waiting" | "done">[], day: number): Tip | null {
  const pool = parts.flatMap((part) => tipsForPart(part, 6));
  const unique = [...new Map(pool.map((tip) => [tip.id, tip])).values()];
  if (unique.length === 0) return null;
  return unique[((day % unique.length) + unique.length) % unique.length]!;
}

/** "formlabs.com" from a source address: the name a reader recognises. */
export function sourceName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "").replace(/^archive-media\./, "");
  } catch {
    return url;
  }
}
