import type { ActivityEntry, BuildLogEntry, BuildPart, Id, Season, WorkSession } from "@/lib/season/types";

/**
 * Coming back after a day or two: what the rest of the team did since this person was last here,
 * with what concerns them (a task of theirs, a part they own, their name) first. Everything is
 * worked out from the trail the team already leaves, so there is nothing extra to fill in.
 */
export interface CatchUp {
  /** Changes that touch this person's own work, newest first. */
  forMe: ActivityEntry[];
  /** Everything else the team did, newest first. */
  others: ActivityEntry[];
  /** Who did something, in the order they last did it. */
  people: Id[];
  total: number;
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Whether an entry touches this person's work: a task they have, a part they own, or their name in it. */
export function concerns(season: Season, entry: ActivityEntry, me: Id): boolean {
  const link = entry.link;
  if (link?.type === "task" && season.tasks.find((task) => task.id === link.id)?.assigneeId === me) return true;
  if (link?.type === "part" && season.build.parts.find((part) => part.id === link.id)?.ownerId === me) return true;
  const name = season.members.find((member) => member.id === me)?.name.trim();
  return Boolean(name) && new RegExp(`(^|[^\\p{L}])${escape(name!)}([^\\p{L}]|$)`, "u").test(entry.text);
}

export function catchUp(season: Season, me: Id, since: number): CatchUp {
  const fresh = season.activity.filter((entry) => entry.byId !== me && typeof entry.at === "number" && entry.at > since).sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  const forMe = fresh.filter((entry) => concerns(season, entry, me));
  const others = fresh.filter((entry) => !forMe.includes(entry));
  return { forMe, others, people: [...new Set(fresh.map((entry) => entry.byId))], total: fresh.length };
}

/** The team's day on the car: who is on it now, what was parked for the next person, and who is stuck. */
export interface TeamDay {
  /** Everyone else working on the car at the moment. */
  now: WorkSession[];
  /** The newest stint on each part from today and yesterday by someone else, with the part's next step. */
  parked: { entry: BuildLogEntry; part: BuildPart | null }[];
  /** Parts someone is stuck on, whoever they are. */
  stuck: BuildPart[];
}

export function teamDay(season: Season, me: Id, limit = 3): TeamDay {
  const seen = new Set<string>();
  const parked: TeamDay["parked"] = [];
  for (const entry of season.buildLog) {
    if (entry.memberId === me || entry.daysAgo > 1) continue;
    const key = entry.partId ?? `car-${entry.memberId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    parked.push({ entry, part: season.build.parts.find((part) => part.id === entry.partId) ?? null });
    if (parked.length >= limit) break;
  }
  return {
    now: season.sessions.filter((session) => session.memberId !== me),
    parked,
    stuck: season.build.parts.filter((part) => !part.done && part.stuck.trim() !== ""),
  };
}

/** A stint left running this long has probably been forgotten rather than worked through. */
export const LONG_SESSION_MIN = 180;
