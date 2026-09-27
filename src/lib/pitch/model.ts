import type { BudgetLine, Identity, JudgeQuestion, Member, PitchMeta, Rehearsal, StandItem, TalkArea, TalkPart } from "@/lib/season/types";
import { isObserver } from "@/lib/season/roles";

/**
 * The judged work that is not the car: the talk, the interviews, the stand and the team's look.
 * Pure functions over the season, so the screens, Today and the tests agree on every number.
 */

export const TALK_AREAS: readonly TalkArea[] = ["team", "design", "testing", "making", "enterprise", "management", "sustainability", "close"];

/** Ten minutes: the usual limit for the judged talk until a team sets its event's own. */
export const DEFAULT_TALK_LIMIT_S = 600;

/** Room a plan should leave under the limit, for nerves, a slow slide and a question mid-talk. */
export const TALK_SPARE_S = 30;

/** A part that runs this much past its plan in a run-through is worth a look. */
export const PART_OVER_S = 15;

/** The things that should follow the team's look, in the order the screen lists them. */
export const IDENTITY_KEYS = ["car", "stand", "portfolios", "slides", "social", "clothing"] as const;

export const BLANK_PITCH: PitchMeta = { talkLimitS: DEFAULT_TALK_LIMIT_S, frameMm: { width: null, depth: null, height: null }, riskAssessment: false };

export const BLANK_IDENTITY: Identity = { colours: [], fonts: { heading: "", body: "" }, tagline: "", logoNote: "", follows: {} };

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

const size = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null);

/** Stored pitch settings made safe, whatever an older copy saved. */
export function normalizePitch(value: unknown): PitchMeta {
  const raw = isObject(value) ? value : {};
  const frame = isObject(raw.frameMm) ? raw.frameMm : {};
  const limit = typeof raw.talkLimitS === "number" && raw.talkLimitS >= 60 && raw.talkLimitS <= 3600 ? raw.talkLimitS : DEFAULT_TALK_LIMIT_S;
  return { talkLimitS: limit, frameMm: { width: size(frame.width), depth: size(frame.depth), height: size(frame.height) }, riskAssessment: raw.riskAssessment === true };
}

/** A stored identity made safe. */
export function normalizeIdentity(value: unknown): Identity {
  const raw = isObject(value) ? value : {};
  const fonts = isObject(raw.fonts) ? raw.fonts : {};
  const colours = Array.isArray(raw.colours) ? raw.colours.filter((colour): colour is Identity["colours"][number] => isObject(colour) && typeof colour.hex === "string" && typeof colour.id === "string") : [];
  const follows = isObject(raw.follows) ? Object.fromEntries(Object.entries(raw.follows).filter(([, on]) => typeof on === "boolean")) : {};
  return {
    colours,
    fonts: { heading: typeof fonts.heading === "string" ? fonts.heading : "", body: typeof fonts.body === "string" ? fonts.body : "" },
    tagline: typeof raw.tagline === "string" ? raw.tagline : "",
    logoNote: typeof raw.logoNote === "string" ? raw.logoNote : "",
    follows: follows as Record<string, boolean>,
  };
}

/** Seconds as a clock: 570 is "9:30". */
export function clock(seconds: number): string {
  if (!Number.isFinite(seconds)) return "–";
  const whole = Math.round(Math.abs(seconds));
  return `${seconds < 0 ? "−" : ""}${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** A time typed as "1:30", "90" or "1.30"; null when it is not one. */
export function parseClock(text: string): number | null {
  const value = text.trim();
  const match = /^(\d{1,2})[:.](\d{1,2})$/.exec(value);
  if (match) {
    const seconds = Number(match[2]);
    return seconds < 60 ? Number(match[1]) * 60 + seconds : null;
  }
  return /^\d{1,4}$/.test(value) ? Number(value) : null;
}

export interface TalkPlan {
  plannedS: number;
  /** Seconds under the limit; negative is over. */
  spareS: number;
  /** Areas the judges score that no part covers yet. */
  missing: TalkArea[];
  /** Parts nobody gives yet. */
  unspoken: TalkPart[];
  /** Each speaker's share, most first. */
  speakers: { memberId: string; seconds: number }[];
  /** Team members who give no part. */
  silent: Member[];
}

/** What the outline adds up to, and what it leaves out. */
export function talkPlan(parts: readonly TalkPart[], limitS: number, members: readonly Member[]): TalkPlan {
  const plannedS = parts.reduce((sum, part) => sum + part.seconds, 0);
  const covered = new Set(parts.map((part) => part.area));
  const shares = new Map<string, number>();
  for (const part of parts) if (part.speakerId) shares.set(part.speakerId, (shares.get(part.speakerId) ?? 0) + part.seconds);
  const team = members.filter((member) => !isObserver(member.role));
  return {
    plannedS,
    spareS: limitS - plannedS,
    missing: parts.length === 0 ? [] : TALK_AREAS.filter((area) => !covered.has(area)),
    unspoken: parts.filter((part) => !part.speakerId || !team.some((member) => member.id === part.speakerId)),
    speakers: [...shares.entries()].map(([memberId, seconds]) => ({ memberId, seconds })).sort((a, b) => b.seconds - a.seconds),
    silent: parts.length === 0 ? [] : team.filter((member) => !shares.has(member.id)),
  };
}

export interface RehearsalReport {
  totalS: number;
  /** Seconds under the limit; negative is over. */
  spareS: number;
  /** Parts that ran well past their plan, longest first. */
  long: { part: TalkPart; overS: number }[];
}

/** How a run-through went against the plan and the limit. */
export function rehearsalReport(rehearsal: Pick<Rehearsal, "parts" | "totalS">, parts: readonly TalkPart[], limitS: number): RehearsalReport {
  const long = parts
    .map((part) => ({ part, overS: (rehearsal.parts[part.id] ?? 0) - part.seconds }))
    .filter((entry) => rehearsal.parts[entry.part.id] !== undefined && entry.overS >= PART_OVER_S)
    .sort((a, b) => b.overS - a.overS);
  return { totalS: rehearsal.totalS, spareS: limitS - rehearsal.totalS, long };
}

const DAY = 86_400_000;

/**
 * The questions to practise next: the shakiest first, then the longest without practice. A question
 * practised in the last week at full confidence is done for now.
 */
export function toPractise(questions: readonly JudgeQuestion[], now: number, count = 3): JudgeQuestion[] {
  const stale = (question: JudgeQuestion) => (question.practisedAt === null ? Number.POSITIVE_INFINITY : now - question.practisedAt);
  return questions
    .filter((question) => !(question.confidence === 3 && question.practisedAt !== null && now - question.practisedAt < 7 * DAY))
    .sort((a, b) => a.confidence - b.confidence || stale(b) - stale(a))
    .slice(0, count);
}

export interface StandSummary {
  ready: number;
  total: number;
  plannedCost: number;
  /** The stand's budget line, when the team has one. */
  budget: BudgetLine | null;
}

/** Where the stand is: what is ready, and what it costs against its budget line. */
export function standSummary(items: readonly StandItem[], budget: readonly BudgetLine[]): StandSummary {
  return {
    ready: items.filter((item) => item.status === "ready").length,
    total: items.length,
    plannedCost: Math.round(items.reduce((sum, item) => sum + (Number.isFinite(item.cost) ? item.cost : 0), 0) * 100) / 100,
    budget: budget.find((line) => line.key === "pit") ?? null,
  };
}

/** A hex colour the way a designer types it; the value in full six-digit form, or null. */
export function parseHex(text: string): string | null {
  const value = text.trim().replace(/^#?/, "#");
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(value)) return `#${[...value.slice(1)].map((char) => char + char).join("")}`.toUpperCase();
  return null;
}
