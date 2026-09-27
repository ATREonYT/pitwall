import type { Season } from "@/lib/season/types";
import { normalizeTeamRules } from "@/lib/spec/team";
import { normalizeIdentity, normalizePitch } from "@/lib/pitch/model";
import { normalizeCover } from "@/lib/season/jobs";

/**
 * How a team's season is stored: one record per thing (a task, a run, a part), so two people
 * working at once only collide when they change the same thing. This file is the whole mapping,
 * both ways, and the diff that finds what changed since the last save. It is pure, so the
 * browser, the server and the tests all agree on it.
 *
 * Counts of days ("due in 3 days", "2 days ago") are relative to the day they were written, so
 * each such record carries that day in `_on`, and reading it later moves the counts on by the days
 * that have passed since. Everything else is stored as it is.
 */

export interface StoredRow {
  kind: string;
  id: string;
  /** Null when the record was removed. */
  data: Record<string, unknown> | null;
  deleted?: boolean;
  /** The team-wide number of the last write. */
  seq?: number;
  /** The number of the first write, which keeps lists in the order they were made. */
  createdSeq?: number;
}

export interface Change {
  kind: string;
  id: string;
  /** Null removes the record. */
  data: Record<string, unknown> | null;
}

/** The id of a kind that holds one value rather than a list. */
export const SINGLE = "_";
const DAY = 86_400_000;

type Item = Record<string, unknown>;

interface Collection {
  kind: string;
  get: (season: Season) => readonly Item[];
  set: (season: Season, items: Item[]) => Season;
  key: (item: Item) => string;
  /** New records go first in the list, as the app keeps runs and the trail. */
  newestFirst: boolean;
  /** Moves day counts on by `days` since the record was written. */
  shift?: (item: Item, days: number) => Item;
  /** Leaves out one person's own state, like how much of a channel they have read. */
  strip?: (item: Item) => Item;
}

const byId = (item: Item) => String(item.id);
const add = (value: unknown, days: number) => (typeof value === "number" ? value + days : value);

function top(kind: keyof Season & string, newestFirst: boolean, extra: Partial<Collection> = {}): Collection {
  return {
    kind,
    get: (season) => season[kind] as unknown as Item[],
    set: (season, items) => ({ ...season, [kind]: items }),
    key: byId,
    newestFirst,
    ...extra,
  };
}

export const COLLECTIONS: Collection[] = [
  top("milestones", false),
  top("tasks", false, { shift: (task, days) => ({ ...task, dueInDays: add(task.dueInDays, -days), idleDays: add(task.idleDays, days) }) }),
  top("versions", true),
  top("runs", true),
  top("trackRuns", true, { shift: (run, days) => ({ ...run, daysAgo: add(run.daysAgo, days) }) }),
  top("starts", true, { shift: (trial, days) => ({ ...trial, daysAgo: add(trial.daysAgo, days) }) }),
  top("buildLog", true, { shift: (entry, days) => ({ ...entry, daysAgo: add(entry.daysAgo, days) }) }),
  top("sessions", false, { key: (session) => String(session.memberId) }),
  top("bookings", false),
  top("sponsors", false),
  top("budget", false, { key: (line) => String(line.key) }),
  top("evidence", true),
  top("channels", false, { strip: (channel) => ({ ...channel, unread: 0 }) }),
  top("messages", false),
  top("risks", false),
  top("checkins", true),
  top("activity", true),
  top("comments", false),
  top("specRecords", true),
  top("portfolios", false, { key: (portfolio) => String(portfolio.key) }),
  top("exports", true),
  top("teacherInvites", false, { key: (invite) => String(invite.email) }),
  top("blackouts", false),
  top("trackDays", true),
  top("aero", true),
  top("frictionTests", true),
  top("measurements", true),
  top("cars", false),
  top("deliverables", false),
  top("handbook", true),
  top("talk", false),
  top("rehearsals", true),
  top("questions", false),
  top("standItems", false),
  top("packing", false),
  top("wheelChanges", true),
  {
    kind: "parts",
    get: (season) => season.build.parts as unknown as Item[],
    set: (season, items) => ({ ...season, build: { ...season.build, parts: items as unknown as Season["build"]["parts"] } }),
    key: byId,
    newestFirst: false,
    shift: (part, days) => {
      const waiting = part.waiting as { on: string; days: number } | null;
      return { ...part, idleDays: add(part.idleDays, days), waiting: waiting ? { ...waiting, days: waiting.days + days } : waiting };
    },
  },
];

/** The team's own fields that are not in the teams table: the event, the season's weeks, the task prefix. */
interface TeamMeta {
  prefix: string;
  className: string;
  eventName: string;
  /** ISO dates, so they stay right however long ago they were written. */
  eventOn: string;
  deadlineOn: string;
  /** Whether the event dates were given by the team rather than a new team's placeholder. */
  eventSet?: boolean;
  startDate: string;
  totalWeeks: number;
  fundraisingTarget: number;
}

interface Single {
  kind: string;
  get: (season: Season) => unknown;
  set: (season: Season, value: unknown) => Season;
  /** Turns the value into what is stored, when that differs from the value itself. */
  encode?: (season: Season) => unknown;
  shift?: (value: Item, days: number) => Item;
}

export const SINGLES: Single[] = [
  { kind: "race", get: (season) => season.race, set: (season, value) => ({ ...season, race: value as Season["race"] }) },
  { kind: "playbook", get: (season) => season.playbook, set: (season, value) => ({ ...season, playbook: value as Season["playbook"] }) },
  {
    kind: "marketing",
    get: (season) => season.marketing,
    set: (season, value) => ({ ...season, marketing: value as Season["marketing"] }),
    shift: (marketing, days) => ({ ...marketing, posts: ((marketing.posts as Item[]) ?? []).map((post) => ({ ...post, dayOffset: add(post.dayOffset, -days) })) }),
  },
  { kind: "evidenceTags", get: (season) => season.evidenceTags, set: (season, value) => ({ ...season, evidenceTags: value as Season["evidenceTags"] }) },
  { kind: "preEvent", get: (season) => season.preEvent, set: (season, value) => ({ ...season, preEvent: Array.isArray(value) ? (value as string[]) : [] }) },
  { kind: "rules", get: (season) => season.rules, set: (season, value) => ({ ...season, rules: normalizeTeamRules(value) }) },
  { kind: "pitch", get: (season) => season.pitch, set: (season, value) => ({ ...season, pitch: normalizePitch(value) }) },
  { kind: "identity", get: (season) => season.identity, set: (season, value) => ({ ...season, identity: normalizeIdentity(value) }) },
  { kind: "cover", get: (season) => season.cover, set: (season, value) => ({ ...season, cover: normalizeCover(value) }) },
  { kind: "buildMeta", get: (season) => season.build.versionId, set: (season, value) => ({ ...season, build: { ...season.build, versionId: String((value as { versionId?: string }).versionId ?? "") } }), encode: (season) => ({ versionId: season.build.versionId }) },
  {
    kind: "teamMeta",
    get: (season) => season.team,
    encode: (season): TeamMeta => ({
      prefix: season.team.prefix,
      className: season.team.className,
      eventName: season.team.event.name,
      eventOn: addDays(season.team.today, season.team.event.daysOut),
      deadlineOn: addDays(season.team.today, season.team.event.deadlineDaysOut),
      eventSet: season.team.event.set,
      startDate: season.team.startDate,
      totalWeeks: season.team.totalWeeks,
      fundraisingTarget: season.team.fundraisingTarget,
    }),
    set: (season, value) => {
      const meta = value as TeamMeta;
      const today = season.team.today;
      return {
        ...season,
        team: {
          ...season.team,
          prefix: meta.prefix || season.team.prefix,
          className: meta.className || season.team.className,
          event: { name: meta.eventName || season.team.event.name, daysOut: daysBetween(today, meta.eventOn), deadlineDaysOut: daysBetween(today, meta.deadlineOn), ...(typeof meta.eventSet === "boolean" ? { set: meta.eventSet } : {}) },
          startDate: meta.startDate || season.team.startDate,
          totalWeeks: meta.totalWeeks || season.team.totalWeeks,
          week: seasonWeek(meta.startDate || season.team.startDate, today, meta.totalWeeks || season.team.totalWeeks),
          fundraisingTarget: typeof meta.fundraisingTarget === "number" ? meta.fundraisingTarget : season.team.fundraisingTarget,
        },
      };
    },
  },
  {
    kind: "jobs",
    get: (season) => season.members,
    encode: (season) => Object.fromEntries(season.members.filter((member) => member.job).map((member) => [member.id, member.job])),
    set: (season, value) => {
      const jobs = (value ?? {}) as Record<string, string>;
      return { ...season, members: season.members.map((member) => (jobs[member.id] ? { ...member, job: jobs[member.id]! } : member)) };
    },
  },
];

const SHIFTED = new Set([...COLLECTIONS.filter((entry) => entry.shift).map((entry) => entry.kind), ...SINGLES.filter((entry) => entry.shift).map((entry) => entry.kind)]);
const COLLECTION_BY_KIND = new Map(COLLECTIONS.map((entry) => [entry.kind, entry]));
const SINGLE_BY_KIND = new Map(SINGLES.map((entry) => [entry.kind, entry]));

/** Every kind the workspace stores; anything else sent to the server is refused. */
export const KINDS: readonly string[] = [...COLLECTIONS.map((entry) => entry.kind), ...SINGLES.map((entry) => entry.kind)];

/** Whole days from one ISO date to another. */
export function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) / DAY) : 0;
}

export function addDays(iso: string, days: number): string {
  const at = Date.parse(`${iso}T00:00:00Z`);
  return new Date((Number.isFinite(at) ? at : Date.now()) + Math.round(days) * DAY).toISOString().slice(0, 10);
}

/** The season week a day falls in, from 1 to the last. */
export function seasonWeek(startDate: string, today: string, totalWeeks: number): number {
  return Math.min(Math.max(1, totalWeeks), Math.max(1, Math.floor(daysBetween(startDate, today) / 7) + 1));
}

function encodeItem(collection: Collection, item: Item, today: string): Record<string, unknown> {
  const plain = collection.strip ? collection.strip(item) : item;
  return SHIFTED.has(collection.kind) ? { ...plain, _on: today } : { ...plain };
}

function encodeSingle(single: Single, season: Season): Record<string, unknown> {
  const value = single.encode ? single.encode(season) : single.get(season);
  const wrapped = Array.isArray(value) || typeof value !== "object" || value === null ? { value } : (value as Record<string, unknown>);
  return SHIFTED.has(single.kind) ? { ...wrapped, _on: season.team.today } : { ...wrapped };
}

function decodeValue(data: Record<string, unknown>, today: string, shift?: (value: Item, days: number) => Item): Item {
  const { _on, ...rest } = data;
  const days = typeof _on === "string" ? daysBetween(_on, today) : 0;
  return shift && days !== 0 ? shift(rest, days) : rest;
}

/** Every record in a season, for a team's first save. */
export function seasonToChanges(season: Season): Change[] {
  return diffSeasons(null, season);
}

/**
 * What changed between two versions of a season, as records to write. The store never edits in
 * place, so a record that is the same object as before has not changed and is skipped cheaply.
 */
export function diffSeasons(before: Season | null, after: Season): Change[] {
  const changes: Change[] = [];
  const today = after.team.today;
  for (const collection of COLLECTIONS) {
    const next = collection.get(after);
    const previous = before ? collection.get(before) : [];
    if (before && next === previous) continue;
    const old = new Map(previous.map((item) => [collection.key(item), item]));
    // Written oldest first, so the order they were made in survives the trip.
    const ordered = collection.newestFirst ? [...next].reverse() : next;
    const seen = new Set<string>();
    for (const item of ordered) {
      const key = collection.key(item);
      if (seen.has(key)) continue;
      seen.add(key);
      const was = old.get(key);
      if (was === item) continue;
      const data = encodeItem(collection, item, today);
      // A record that differs only in what is left out (how much of a channel one person has read) is not a change.
      if (was && collection.strip && JSON.stringify(encodeItem(collection, was, today)) === JSON.stringify(data)) continue;
      changes.push({ kind: collection.kind, id: key, data });
    }
    for (const key of old.keys()) if (!seen.has(key)) changes.push({ kind: collection.kind, id: key, data: null });
  }
  for (const single of SINGLES) {
    if (before && single.get(before) === single.get(after)) continue;
    const encoded = encodeSingle(single, after);
    if (before && JSON.stringify(encodeSingle(single, before)) === JSON.stringify(encoded)) continue;
    changes.push({ kind: single.kind, id: SINGLE, data: encoded });
  }
  return changes;
}

/**
 * Lays stored records over a season: the team's first load over a blank season, or a later batch
 * of changes over the one on screen. Records the caller is still saving are left as they are, so
 * what someone just typed is never overwritten by an older copy coming back.
 */
export function applyRows(season: Season, rows: readonly StoredRow[], keep: (kind: string, id: string) => boolean = () => false, decoded: Map<StoredRow, Item> = new Map()): Season {
  const today = season.team.today;
  let next = season;
  const byKind = new Map<string, StoredRow[]>();
  for (const row of rows) byKind.set(row.kind, [...(byKind.get(row.kind) ?? []), row]);

  for (const [kind, batch] of byKind) {
    const single = SINGLE_BY_KIND.get(kind);
    if (single) {
      const row = batch.filter((entry) => entry.id === SINGLE && entry.data && !entry.deleted).at(-1);
      if (!row || keep(kind, SINGLE)) continue;
      const value = decoded.get(row) ?? decodeValue(row.data!, today, single.shift);
      decoded.set(row, value);
      next = single.set(next, "value" in value && Object.keys(value).length === 1 ? value.value : value);
      continue;
    }
    const collection = COLLECTION_BY_KIND.get(kind);
    if (!collection) continue;
    const items = [...collection.get(next)];
    const index = new Map(items.map((item, at) => [collection.key(item), at]));
    const removed = new Set<string>();
    const added: { item: Item; order: number }[] = [];
    for (const row of batch) {
      if (keep(kind, row.id)) continue;
      if (row.deleted || !row.data) {
        removed.add(row.id);
        continue;
      }
      const item = decoded.get(row) ?? decodeValue(row.data, today, collection.shift);
      decoded.set(row, item);
      const at = index.get(row.id);
      if (at !== undefined) items[at] = item;
      else added.push({ item, order: row.createdSeq ?? row.seq ?? 0 });
    }
    // New records join the list where the app would have put them: first or last, oldest to newest.
    added.sort((a, b) => a.order - b.order);
    const fresh = added.map((entry) => entry.item);
    const kept = items.filter((item) => !removed.has(collection.key(item)));
    next = collection.set(next, collection.newestFirst ? [...fresh.reverse(), ...kept] : [...kept, ...fresh]);
  }
  return next;
}
