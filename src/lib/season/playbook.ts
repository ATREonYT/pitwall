import type { EvidenceSection } from "@/lib/season/types";

/**
 * Everything a season asks of a team, in the order it has to happen, from the research in
 * docs/research/season.md. Structure lives here; the words live in en.json under `playbook`.
 *
 * Each play is dated in weeks before its anchor (the event, or the portfolio deadline), for a
 * season of about twenty weeks. Shorter seasons compress the same order (see plan.ts).
 */
export type PhaseKey = "setup" | "identity" | "concept" | "design" | "make" | "test" | "portfolio" | "present" | "race";
/** The six judged areas, in the order the scorecards list them. */
export type AreaKey = "scrutineering" | "engineering" | "project" | "enterprise" | "presentation" | "racing";
export type RoleKey = "manager" | "design" | "manufacturing" | "graphics" | "resources";
/** Core: needed to compete at all. Strong: what good teams do. Stretch: what winning teams add. */
export type Tier = "core" | "strong" | "stretch";

export interface Play {
  id: string;
  phase: PhaseKey;
  area: AreaKey;
  role: RoleKey;
  tier: Tier;
  /** Team hours it usually takes. */
  hours: number;
  /** When it should be finished, in weeks before the anchor. Negative is after it. */
  weeksBefore: number;
  anchor: "event" | "deadline";
  /** Plays that have to be finished first. */
  after: string[];
  /** The portfolio section the finished work is evidence for. */
  evidence?: EvidenceSection;
  /** A moment rather than a piece of work: a freeze, a submission, the race. */
  point?: boolean;
}

export const PHASES: PhaseKey[] = ["setup", "identity", "concept", "design", "make", "test", "portfolio", "present", "race"];
export const AREAS: AreaKey[] = ["scrutineering", "engineering", "project", "enterprise", "presentation", "racing"];
export const ROLES: RoleKey[] = ["manager", "design", "manufacturing", "graphics", "resources"];
export const TIERS: Tier[] = ["core", "strong", "stretch"];

/** Points per judged area at the 2025 international final, 1,000 in all. National splits differ. */
export const AREA_POINTS: Record<AreaKey, number> = { scrutineering: 160, engineering: 180, project: 90, enterprise: 180, presentation: 140, racing: 250 };

/** Who usually leads each phase, which is who answers for its milestone. */
export const PHASE_LEAD: Record<PhaseKey, RoleKey> = { setup: "manager", identity: "resources", concept: "design", design: "design", make: "manufacturing", test: "manufacturing", portfolio: "manager", present: "graphics", race: "manager" };

/** The phases each phase waits on, for the milestone chain a new plan is drawn with. */
export const PHASE_AFTER: Record<PhaseKey, PhaseKey[]> = { setup: [], identity: ["setup"], concept: ["setup"], design: ["concept"], make: ["design"], test: ["make"], portfolio: ["design"], present: ["identity"], race: ["test"] };

/** The length of season the dates below are written for. */
export const TEMPLATE_WEEKS = 20;

/**
 * Where in the workspace each step is actually done, for the steps that have a place: the plan
 * says what and when, and one press takes you to the screen that does it.
 */
export const PLAY_WHERE: Record<string, string> = {
  "team-roles": "/app/team",
  "read-rules": "/app/car?tab=spec",
  "risk-register": "/app/plan?tab=risks",
  "season-plan": "/app/plan?tab=timeline",
  "team-identity": "/app/pitch?tab=identity",
  budget: "/app/money?tab=budget",
  "sponsor-pack": "/app/money",
  "sponsor-outreach": "/app/money",
  "social-accounts": "/app/marketing?tab=channels",
  "marketing-plan": "/app/marketing",
  cfd: "/app/car?tab=aero",
  iterate: "/app/car?tab=versions",
  "rules-check": "/app/car?tab=spec",
  renders: "/app/car?tab=spec",
  drawings: "/app/car?tab=spec",
  "book-machine": "/app/car?tab=workshop",
  cam: "/app/car?tab=workshop",
  "dry-run": "/app/car?tab=workshop",
  "machine-body": "/app/car?tab=workshop",
  "wheels-wings": "/app/car",
  "finish-paint": "/app/car",
  assemble: "/app/car",
  "spare-car": "/app/car",
  "track-test": "/app/race?tab=runs",
  "self-scrutineer": "/app/car?tab=spec",
  "reaction-practice": "/app/race?tab=starts",
  "pit-stop": "/app/race?tab=starts",
  "pm-evidence": "/app/portfolio?tab=checklist",
  "de-portfolio": "/app/portfolio?tab=checklist",
  "enterprise-portfolio": "/app/portfolio?tab=checklist",
  "ai-log": "/app/team",
  submit: "/app/portfolio?tab=exports",
  "pit-design": "/app/pitch?tab=stand",
  "pit-build": "/app/pitch?tab=stand",
  presentation: "/app/pitch",
  rehearse: "/app/pitch",
  pack: "/app/pitch?tab=stand",
};

/**
 * A head start: the steps teams that do well begin in their first weeks, long before the plan's
 * own dates would have them. They are the ones with long lead times (machine slots, sponsors'
 * decisions, parts that take weeks to arrive) and the habits that pay off all season. `day` is
 * when to aim for, in days from when the team asks.
 */
export const HEAD_START: readonly { id: string; day: number }[] = [
  { id: "read-rules", day: 3 },
  { id: "team-roles", day: 3 },
  { id: "meeting-rhythm", day: 5 },
  { id: "book-machine", day: 7 },
  { id: "budget", day: 10 },
  { id: "aero-research", day: 14 },
  { id: "order-blocks", day: 14 },
  { id: "sponsor-pack", day: 21 },
];

const p = (id: string, phase: PhaseKey, area: AreaKey, role: RoleKey, tier: Tier, hours: number, weeksBefore: number, after: string[] = [], extra: Partial<Play> = {}): Play => ({
  id,
  phase,
  area,
  role,
  tier,
  hours,
  weeksBefore,
  anchor: "event",
  after,
  ...extra,
});

export const PLAYS: Play[] = [
  // Set up the team
  p("team-roles", "setup", "project", "manager", "core", 1, 20),
  p("read-rules", "setup", "scrutineering", "manager", "core", 3, 20),
  p("register", "setup", "project", "manager", "core", 1, 19, ["team-roles"]),
  p("project-charter", "setup", "project", "manager", "strong", 3, 19, ["team-roles"], { evidence: "project_management" }),
  p("season-plan", "setup", "project", "manager", "core", 2, 19, ["read-rules"], { evidence: "project_management" }),
  p("meeting-rhythm", "setup", "project", "manager", "core", 1, 19, ["team-roles"]),
  p("risk-register", "setup", "project", "manager", "strong", 1, 18, ["season-plan"], { evidence: "project_management" }),
  // Identity and funding
  p("team-identity", "identity", "enterprise", "graphics", "core", 6, 18, ["team-roles"], { evidence: "enterprise" }),
  p("budget", "identity", "enterprise", "resources", "core", 3, 18, ["read-rules"], { evidence: "enterprise" }),
  p("sponsor-pack", "identity", "enterprise", "resources", "core", 6, 17, ["team-identity", "budget"], { evidence: "enterprise" }),
  p("social-accounts", "identity", "enterprise", "graphics", "strong", 2, 17, ["team-identity"]),
  p("marketing-plan", "identity", "enterprise", "graphics", "strong", 3, 16, ["social-accounts"], { evidence: "enterprise" }),
  p("sponsor-outreach", "identity", "enterprise", "resources", "core", 6, 15, ["sponsor-pack"], { evidence: "enterprise" }),
  p("outreach", "identity", "enterprise", "manager", "stretch", 3, 9, ["team-identity"], { evidence: "enterprise" }),
  p("sustainability", "identity", "enterprise", "resources", "stretch", 1, 8, ["budget"], { evidence: "enterprise" }),
  // Research and concept
  p("aero-research", "concept", "engineering", "design", "core", 6, 17, ["read-rules"], { evidence: "design_engineering" }),
  p("design-goals", "concept", "engineering", "design", "strong", 1, 16, ["aero-research"]),
  p("concepts", "concept", "engineering", "design", "core", 5, 15, ["aero-research"], { evidence: "design_engineering" }),
  // CAD and analysis
  p("cad-model", "design", "engineering", "design", "core", 12, 13, ["concepts"], { evidence: "design_engineering" }),
  p("cfd", "design", "engineering", "design", "strong", 8, 11, ["cad-model"], { evidence: "design_engineering" }),
  p("iterate", "design", "engineering", "design", "strong", 8, 10, ["cfd"], { evidence: "design_engineering" }),
  p("rules-check", "design", "scrutineering", "design", "core", 2, 9, ["cad-model"]),
  p("cad-freeze", "design", "engineering", "design", "core", 0.5, 9, ["rules-check", "iterate"], { point: true }),
  p("renders", "design", "scrutineering", "graphics", "core", 3, 6, ["cad-freeze"], { evidence: "design_engineering" }),
  p("drawings", "design", "scrutineering", "design", "core", 5, 1, ["cad-freeze"], { anchor: "deadline", evidence: "design_engineering" }),
  // Manufacture
  p("order-blocks", "make", "engineering", "resources", "core", 1, 12, ["budget"]),
  p("book-machine", "make", "engineering", "manufacturing", "core", 0.5, 11, ["read-rules"]),
  p("cam", "make", "engineering", "manufacturing", "core", 4, 8, ["cad-freeze"], { evidence: "design_engineering" }),
  p("dry-run", "make", "engineering", "manufacturing", "strong", 2, 8, ["cam"]),
  p("machine-body", "make", "engineering", "manufacturing", "core", 6, 7, ["cam", "order-blocks", "book-machine"], { evidence: "design_engineering" }),
  p("wheels-wings", "make", "engineering", "manufacturing", "core", 6, 7, ["cad-freeze"]),
  p("finish-paint", "make", "scrutineering", "manufacturing", "core", 6, 6, ["machine-body", "team-identity"]),
  p("assemble", "make", "scrutineering", "manufacturing", "core", 4, 5, ["finish-paint", "wheels-wings"]),
  p("spare-car", "make", "racing", "manufacturing", "strong", 6, 4, ["assemble"]),
  // Test and prove
  p("track-test", "test", "racing", "manufacturing", "core", 4, 4, ["assemble"], { evidence: "design_engineering" }),
  p("self-scrutineer", "test", "scrutineering", "manufacturing", "core", 2, 3, ["assemble"]),
  p("test-evidence", "test", "engineering", "design", "strong", 1, 3, ["track-test"], { evidence: "design_engineering" }),
  p("reaction-practice", "test", "racing", "manager", "core", 2, 2),
  p("pit-stop", "test", "racing", "manufacturing", "stretch", 3, 3, ["assemble"]),
  // Portfolios and submission, dated from the deadline
  p("pm-evidence", "portfolio", "project", "manager", "core", 5, 1, ["season-plan"], { anchor: "deadline", evidence: "project_management" }),
  p("de-portfolio", "portfolio", "engineering", "design", "core", 12, 1, ["cad-freeze"], { anchor: "deadline", evidence: "design_engineering" }),
  p("enterprise-portfolio", "portfolio", "enterprise", "resources", "core", 10, 1, ["sponsor-outreach"], { anchor: "deadline", evidence: "enterprise" }),
  p("ai-log", "portfolio", "project", "manager", "core", 1, 0.3, ["de-portfolio", "enterprise-portfolio"], { anchor: "deadline" }),
  p("proofread", "portfolio", "project", "manager", "core", 2, 0.3, ["de-portfolio", "enterprise-portfolio", "pm-evidence"], { anchor: "deadline" }),
  p("submit", "portfolio", "project", "manager", "core", 0.5, 0, ["proofread", "ai-log", "drawings", "renders"], { anchor: "deadline", point: true }),
  p("print", "portfolio", "enterprise", "resources", "core", 1, 1, ["submit"]),
  // Pit display and presentation
  p("pit-design", "present", "enterprise", "graphics", "core", 6, 5, ["team-identity"], { evidence: "enterprise" }),
  p("uniform", "present", "enterprise", "resources", "strong", 1, 4, ["team-identity"]),
  p("presentation", "present", "presentation", "manager", "core", 5, 3, ["cad-freeze"]),
  p("pit-build", "present", "enterprise", "graphics", "core", 8, 2, ["pit-design"]),
  p("rehearse", "present", "presentation", "manager", "core", 4, 1, ["presentation"]),
  // Race week and after
  p("logistics", "race", "project", "resources", "core", 2, 2, ["register"]),
  p("pack", "race", "racing", "manufacturing", "core", 1, 0, ["self-scrutineer"]),
  p("race-day", "race", "racing", "manager", "core", 0, 0, ["pack"], { point: true }),
  p("thank-sponsors", "race", "enterprise", "resources", "core", 2, -1, ["race-day"]),
  p("handover", "race", "project", "manager", "strong", 2, -2, ["race-day"]),
];

const BY_ID = new Map(PLAYS.map((play) => [play.id, play]));

export function playById(id: string): Play | undefined {
  return BY_ID.get(id);
}
