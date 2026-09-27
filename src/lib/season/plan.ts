import { messages } from "@/lib/messages";
import { criticalPath, isOpen, milestoneProgress, parseShortDate, todayDate } from "@/lib/season/derive";
import { AREAS, AREA_POINTS, HEAD_START, PHASE_AFTER, PHASE_LEAD, PLAYS, TEMPLATE_WEEKS, playById, type AreaKey, type PhaseKey, type Play, type RoleKey } from "@/lib/season/playbook";
import type { Id, Member, Milestone, Season, Task } from "@/lib/season/types";
import { isObserver } from "@/lib/season/roles";

/**
 * The season engine: it turns the playbook into dated, owned tasks, tells a team what it has
 * covered, and chooses the one thing each person should do next. Pure functions over the
 * season, so the store, the screens and the tests all read the same answers.
 */

const DAY = 86_400_000;
/** The soonest a newly planned step falls due, so nobody opens the app to a plan that is already late. */
export const MIN_LEAD_DAYS = 2;
/** How many things one person should have in progress at once before finishing one. */
export const WIP_LIMIT = 2;
/** How many tasks a person sees after the next one. Everything else waits out of sight. */
export const QUEUE_AFTER = 2;

type PlayCopy = { title: string; done: string; why: string };
const PLAY_COPY = messages.playbook.plays as Record<string, PlayCopy>;

/** The words for a step: its title, its finish line and why it matters. */
export function playCopy(id: string): PlayCopy | undefined {
  return PLAY_COPY[id];
}

/** Day of the week today falls on, Monday first. */
function weekday(season: Season): number {
  return (todayDate(season).getUTCDay() + 6) % 7;
}

/** Season week a date lands in, from its distance in days from today. */
export function weekOfDay(season: Season, days: number): number {
  return season.team.week + Math.floor((weekday(season) + days) / 7);
}

/** The steps this team sees: every must-do and strong step, and the stretch ones when chosen or already under way. */
export function visiblePlays(season: Season): Play[] {
  const touched = new Set([...season.tasks.map((task) => task.playId), ...Object.keys(season.playbook.marks)]);
  return PLAYS.filter((play) => play.tier !== "stretch" || season.playbook.stretch || touched.has(play.id));
}

/**
 * How much of the template's twenty weeks this team's season has, from its first week to the
 * event. A shorter season keeps the same order and squeezes the gaps; a longer one keeps the dates.
 */
export function compression(season: Season): number {
  const seasonDays = (season.team.week - 1) * 7 + weekday(season) + season.team.event.daysOut;
  return Math.min(1, Math.max(0.25, seasonDays / (TEMPLATE_WEEKS * 7)));
}

function anchorDays(season: Season, play: Play): number {
  return play.anchor === "event" ? season.team.event.daysOut : season.team.event.deadlineDaysOut;
}

/** When a step should be finished, in days from today, from the team's own event and deadline. */
export function idealDue(season: Season, play: Play, factor = compression(season)): number {
  return Math.round(anchorDays(season, play) - play.weeksBefore * 7 * factor);
}

/** Days a piece of work needs at the hours one person said they have, which is also how long a step needs after the steps before it. */
function spanDays(hours: number, hoursPerWeek: number): number {
  return Math.min(21, Math.max(1, Math.round((hours / Math.max(1, hoursPerWeek)) * 7)));
}

/**
 * Where a task's hours fall, by season week: spread over the days it takes up to its due date,
 * rather than all on the day it is due. Late work counts in this week.
 */
export function hoursByWeekFor(season: Season, dueInDays: number, hours: number): Map<number, number> {
  const out = new Map<number, number>();
  const end = Math.max(0, dueInDays);
  const start = Math.max(0, end - spanDays(hours, season.playbook.hoursPerWeek) + 1);
  const perDay = hours / (end - start + 1);
  for (let day = start; day <= end; day += 1) {
    const week = weekOfDay(season, day);
    out.set(week, (out.get(week) ?? 0) + perDay);
  }
  return out;
}

export type PlayStatus = "done" | "planned" | "missing" | "skipped";

export interface PlayCoverage {
  play: Play;
  status: PlayStatus;
  /** Tasks that deliver it, open or finished. */
  tasks: Task[];
  /** A milestone that stands for it, like the design freeze. */
  milestone?: Milestone;
  /** When it is due, in days from today: its last open task, its milestone, or its ideal date when nothing is planned yet. */
  dueInDays: number;
  /** Past its date and not finished. */
  late: boolean;
}

/** Every visible step with where the team stands on it. */
export function coverage(season: Season): PlayCoverage[] {
  return visiblePlays(season).map((play) => coverOne(season, play));
}

function coverOne(season: Season, play: Play, factor = compression(season)): PlayCoverage {
  const tasks = season.tasks.filter((task) => task.playId === play.id);
  const open = tasks.filter(isOpen);
  const milestone = season.milestones.find((entry) => entry.playId === play.id);
  const mark = season.playbook.marks[play.id];
  let status: PlayStatus = "missing";
  if (mark === "skip") status = "skipped";
  else if (mark === "done") status = "done";
  else if (tasks.length > 0) status = open.length === 0 ? "done" : "planned";
  else if (milestone) status = milestone.end < season.team.week && milestoneProgress(season, milestone) >= 1 ? "done" : "planned";
  else if (play.id === "race-day") status = season.team.event.daysOut < 0 ? "done" : "planned";
  const dueInDays = open.length > 0 ? Math.max(...open.map((task) => task.dueInDays)) : milestone ? (milestone.end - season.team.week) * 7 + (6 - weekday(season)) : play.id === "race-day" ? season.team.event.daysOut : idealDue(season, play, factor);
  const late = (status === "planned" && open.some((task) => task.dueInDays < 0)) || (status === "missing" && dueInDays < 0);
  return { play, status, tasks, milestone, dueInDays, late };
}

/** Coverage for the steps named, visible or not. */
function coverageById(season: Season): Map<string, PlayCoverage> {
  const factor = compression(season);
  return new Map(PLAYS.map((play) => [play.id, coverOne(season, play, factor)]));
}

/** Words in a job title that say someone holds a role outright, and words that say they are close to it. */
const ROLE_JOBS: Record<RoleKey, { main: RegExp; near: RegExp }> = {
  manager: { main: /manag|lead|captain|principal/i, near: /coordinat|organis|organiz/i },
  design: { main: /design eng|cad|aero|design lead|^design$/i, near: /engineer|design/i },
  manufacturing: { main: /manufactur|machin|cnc|workshop/i, near: /build|test|make|engineer/i },
  graphics: { main: /graphic|brand|visual|media|livery/i, near: /market|social|communicat/i },
  resources: { main: /resource|sponsor|financ|budget|business|enterprise/i, near: /market/i },
};

/** Who else can pick a step up when nobody holds the role, in the order a team would ask them. */
const ROLE_FALLBACK: Record<RoleKey, RoleKey[]> = {
  manager: ["manager"],
  design: ["design", "manufacturing", "manager"],
  manufacturing: ["manufacturing", "design", "manager"],
  graphics: ["graphics", "resources", "manager"],
  resources: ["resources", "graphics", "manager"],
};

function holdsRole(member: Member, role: RoleKey, strength: "main" | "near" = "near"): boolean {
  if (role === "manager" && member.role === "manager") return true;
  // A graphic designer is not a design engineer, whatever the word says.
  if (role === "design" && ROLE_JOBS.graphics.main.test(member.job) && !/engineer/i.test(member.job)) return false;
  return ROLE_JOBS[role].main.test(member.job) || (strength === "near" && ROLE_JOBS[role].near.test(member.job));
}

/**
 * The person a step goes to: whoever holds its role outright, else someone close to it, else the
 * next closest role, and among several the one carrying the least. `load` is hours already given
 * out, and is not changed.
 */
export function memberForRole(season: Season, role: RoleKey, load: Map<Id, number> = new Map()): Member | undefined {
  const people = season.members.filter((member) => !isObserver(member.role));
  const lightest = (list: Member[]) => [...list].sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0))[0];
  for (const candidate of ROLE_FALLBACK[role]) {
    for (const strength of ["main", "near"] as const) {
      const holders = people.filter((member) => holdsRole(member, candidate, strength));
      if (holders.length > 0) return lightest(holders);
    }
  }
  return lightest(people);
}

/** Exam weeks and holidays as day ranges from today. */
function blackoutRanges(season: Season): { from: number; to: number }[] {
  const today = todayDate(season).getTime();
  return season.blackouts.flatMap((blackout) => {
    const from = parseShortDate(season, blackout.from);
    const to = parseShortDate(season, blackout.to);
    return from && to ? [{ from: Math.round((from.getTime() - today) / DAY), to: Math.round((to.getTime() - today) / DAY) }] : [];
  });
}

/**
 * Moves a due date out of an exam week: to the day before it when that still leaves room after
 * the steps it waits on, else to the day after.
 */
function clearOfBlackouts(day: number, ranges: { from: number; to: number }[], floor: number): number {
  let out = day;
  for (const range of ranges) {
    if (out >= range.from && out <= range.to) out = range.from - 1 >= Math.max(MIN_LEAD_DAYS, floor) ? range.from - 1 : range.to + 1;
  }
  return out;
}

export interface FitWeek {
  week: number;
  /** All open work that week, new steps included. */
  hours: number;
  /** The part of it the new steps add. */
  added: number;
  capacity: number;
}

/** What a plan asks of the team, checked against the hours it said it has. */
export interface FitReport {
  count: number;
  hours: number;
  firstWeek: number;
  lastWeek: number;
  /** Open hours per season week with the new work added, from this week to the last. */
  weeks: FitWeek[];
  /** Weeks asking for more than the team has. */
  over: FitWeek[];
  /** Steps squeezed against their deadline by the steps that have to come first. */
  tight: string[];
  /** A person carrying half as much again as their hours in some week. */
  heavy: { memberId: Id; week: number; hours: number }[];
}

export interface Scheduled {
  tasks: Task[];
  /** Milestones this plan drew. */
  milestones: Milestone[];
  /** Milestones that were there already and had to widen to hold their new steps. */
  grown: Milestone[];
  report: FitReport;
}

/** Where work lives before the season is set up: a head start, or a task added before any plan. */
export const START_MILESTONE = "m-start";

export function gettingStarted(season: Season, start: number, end: number): Milestone {
  return { id: START_MILESTONE, title: messages.workspace.startMilestone, ownerRole: messages.playbook.roles.manager, ownerId: season.me, start, end, bufferWeeks: 0, dependsOn: [], critical: false, phase: "setup" };
}

/** A season's milestones with the ones a plan widened swapped in and the ones it drew added. */
export function withScheduled(existing: readonly Milestone[], scheduled: Pick<Scheduled, "milestones" | "grown">): Milestone[] {
  const grown = new Map(scheduled.grown.map((milestone) => [milestone.id, milestone]));
  return [...existing.map((milestone) => grown.get(milestone.id) ?? milestone), ...scheduled.milestones];
}

function unique(base: string, taken: Set<string>): string {
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

/**
 * Plans the steps named: each gets a date back from the event or the deadline, squeezed to the
 * season the team has, at least a working span after the steps it waits on, clear of exam weeks,
 * and an owner by role. Steps whose date has already gone are spread over the coming days at the
 * pace the team can keep, rather than all falling due tomorrow.
 */
export function schedule(season: Season, ids: string[], early: Readonly<Record<string, number>> = {}): Scheduled {
  const wanted = new Set(ids);
  const factor = compression(season);
  const cover = coverageById(season);
  const hoursPerWeek = season.playbook.hoursPerWeek;
  const people = season.members.filter((member) => !isObserver(member.role));
  const capacity = Math.max(1, people.length) * hoursPerWeek;
  const ranges = blackoutRanges(season);

  // The dates of everything already planned, which new steps have to follow.
  const due = new Map<string, number>();
  for (const entry of cover.values()) if (entry.status === "planned") due.set(entry.play.id, entry.dueInDays);

  // Hours each person already carries, in total and week by week, so new work goes where there is room.
  const load = new Map<Id, number>();
  const weekLoad = new Map<string, number>();
  const carry = (memberId: Id, dueInDays: number, hours: number) => {
    load.set(memberId, (load.get(memberId) ?? 0) + hours);
    for (const [week, share] of hoursByWeekFor(season, dueInDays, hours)) weekLoad.set(`${memberId}:${week}`, (weekLoad.get(`${memberId}:${week}`) ?? 0) + share);
  };
  for (const task of season.tasks) if (isOpen(task) && task.assigneeId) carry(task.assigneeId, task.dueInDays, task.estimateMin / 60);
  // The person whose job it is keeps a step until it would put them half as much again over their
  // hours in some week. Then it goes to the least busy of the people who could do it, then to anyone
  // with room, and only when nobody has room does it stay where it belongs.
  const ownerFor = (play: Play, day: number): Member | undefined => {
    const weeks = [...hoursByWeekFor(season, day, play.hours)];
    const peak = (member: Member) => Math.max(0, ...weeks.map(([week, share]) => (weekLoad.get(`${member.id}:${week}`) ?? 0) + share));
    const preferred = memberForRole(season, play.role, load);
    if (!preferred || peak(preferred) <= hoursPerWeek * 1.5) return preferred;
    const byPeak = (list: Member[]) => [...list].sort((a, b) => peak(a) - peak(b))[0];
    const able = byPeak(people.filter((member) => member.id !== preferred.id && ROLE_FALLBACK[play.role].some((role) => holdsRole(member, role))));
    if (able && peak(able) <= hoursPerWeek * 1.25) return able;
    const anyone = byPeak(people.filter((member) => member.id !== preferred.id));
    return anyone && peak(anyone) <= hoursPerWeek * 1.25 ? anyone : preferred;
  };

  const takenIds = new Set([...season.tasks.map((task) => task.id), ...season.milestones.map((milestone) => milestone.id)]);
  let keyNumber = season.tasks.reduce((best, task) => Math.max(best, Number(task.key.split("-")[1] ?? 0)), 0);
  const milestones = [...season.milestones];
  const created: Milestone[] = [];
  const tasks: Task[] = [];
  const openTaskFor = new Map<string, Id[]>();
  for (const task of season.tasks) if (task.playId && isOpen(task)) openTaskFor.set(task.playId, [...(openTaskFor.get(task.playId) ?? []), task.id]);
  const tight: string[] = [];
  let catchUp = 0;

  // A head start's steps share "Getting started" rather than each drawing its phase's milestone
  // weeks before the rest of that phase, which the season's setup draws when it comes.
  const grown = new Map<Id, Milestone>();
  const startMilestone = (week: number): Milestone => {
    const index = milestones.findIndex((milestone) => milestone.id === START_MILESTONE);
    const found = milestones[index];
    if (!found) {
      const milestone = gettingStarted(season, week, week);
      milestones.push(milestone);
      created.push(milestone);
      return milestone;
    }
    if (created.includes(found) || grown.has(found.id)) {
      found.start = Math.min(found.start, week);
      found.end = Math.max(found.end, week);
      return found;
    }
    if (found.start <= week && week <= found.end) return found;
    // One that was already there is copied before it widens: the season's own stays as it was.
    const wider = { ...found, start: Math.min(found.start, week), end: Math.max(found.end, week) };
    milestones[index] = wider;
    grown.set(wider.id, wider);
    return wider;
  };

  const phaseMilestone = (phase: PhaseKey, week: number): Milestone => {
    const same = milestones.filter((milestone) => milestone.phase === phase && !milestone.point);
    if (same.length > 0) {
      const distance = (milestone: Milestone) => (week < milestone.start ? milestone.start - week : week > milestone.end ? week - milestone.end : 0);
      const best = [...same].sort((a, b) => distance(a) - distance(b))[0]!;
      // A milestone this plan drew grows to hold its steps; one the team drew keeps its dates.
      if (created.includes(best)) {
        best.start = Math.min(best.start, week);
        best.end = Math.max(best.end, week);
      }
      return best;
    }
    const lead = PHASE_LEAD[phase];
    const owner = memberForRole(season, lead, load);
    const milestone: Milestone = {
      id: unique(`m-${phase}`, takenIds),
      title: messages.playbook.phases[phase].title,
      ownerRole: messages.playbook.roles[lead],
      ownerId: owner?.id ?? season.me,
      start: week,
      end: week,
      bufferWeeks: phase === "design" || phase === "make" || phase === "portfolio" ? 1 : 0,
      dependsOn: PHASE_AFTER[phase].flatMap((before) => milestones.filter((entry) => entry.phase === before && !entry.point).slice(-1).map((entry) => entry.id)),
      critical: phase === "design" || phase === "make" || phase === "test",
      phase,
    };
    milestones.push(milestone);
    created.push(milestone);
    return milestone;
  };

  for (const play of PLAYS) {
    if (!wanted.has(play.id) || play.id === "race-day") continue;
    // A head start names its own day, well before the plan's; the rest follow the event.
    let day = early[play.id] ?? idealDue(season, play, factor);
    if (day < MIN_LEAD_DAYS) {
      // Its date has gone: catch it up at the pace the team can manage, earliest first.
      day = MIN_LEAD_DAYS + Math.floor(catchUp / (capacity / 7));
      catchUp += play.hours;
    }
    const span = spanDays(play.hours, hoursPerWeek);
    let floor = MIN_LEAD_DAYS;
    for (const before of play.after) {
      const at = due.get(before);
      if (at !== undefined) floor = Math.max(floor, at + span);
    }
    day = clearOfBlackouts(Math.max(day, floor), ranges, floor);
    const limit = play.weeksBefore >= 0 ? anchorDays(season, play) : Number.POSITIVE_INFINITY;
    if (day > limit) {
      day = limit;
      tight.push(play.id);
    }
    due.set(play.id, day);

    const week = Math.max(1, weekOfDay(season, day));
    const owner = ownerFor(play, day);
    if (owner) carry(owner.id, day, play.hours);
    // Thanks and the handover land after the event; their milestone stays on the season's last week.
    const milestone = early[play.id] !== undefined ? startMilestone(week) : phaseMilestone(play.phase, Math.min(week, season.team.totalWeeks));
    const copy = PLAY_COPY[play.id];
    keyNumber += 1;
    const task: Task = {
      id: unique(`t-${play.id}`, takenIds),
      key: `${season.team.prefix}-${keyNumber}`,
      title: copy?.title ?? play.id,
      description: copy?.done ?? "",
      status: "todo",
      assigneeId: owner?.id ?? null,
      milestoneId: milestone.id,
      estimateMin: Math.max(15, Math.round(play.hours * 60)),
      dueInDays: day,
      priority: play.point ? 3 : play.tier === "core" ? 2 : 1,
      blockedBy: play.after.flatMap((before) => openTaskFor.get(before) ?? []),
      idleDays: 0,
      threadId: null,
      playId: play.id,
    };
    tasks.push(task);
    openTaskFor.set(play.id, [task.id]);

    // The big moments stay on the timeline as points: the freeze and the submission.
    if (play.point && !milestones.some((entry) => entry.playId === play.id)) {
      const point: Milestone = { id: unique(`m-${play.id}`, takenIds), title: copy?.title ?? play.id, ownerRole: messages.playbook.roles[play.role], ownerId: owner?.id ?? season.me, start: week, end: week, bufferWeeks: 0, dependsOn: [milestone.id], critical: true, point: true, phase: play.phase, playId: play.id };
      milestones.push(point);
      created.push(point);
    }
  }

  return { tasks, milestones: created, grown: [...grown.values()], report: fit(season, tasks, capacity, tight) };
}

function fit(season: Season, added: Task[], capacity: number, tight: string[]): FitReport {
  const byWeek = new Map<number, number>();
  const addedByWeek = new Map<number, number>();
  const byPerson = new Map<string, number>();
  const fresh = new Set(added.map((task) => task.id));
  for (const task of [...season.tasks.filter(isOpen), ...added]) {
    for (const [week, share] of hoursByWeekFor(season, task.dueInDays, task.estimateMin / 60)) {
      byWeek.set(week, (byWeek.get(week) ?? 0) + share);
      if (fresh.has(task.id)) addedByWeek.set(week, (addedByWeek.get(week) ?? 0) + share);
      if (task.assigneeId) byPerson.set(`${task.assigneeId}:${week}`, (byPerson.get(`${task.assigneeId}:${week}`) ?? 0) + share);
    }
  }
  const round = (hours: number) => Math.round(hours * 10) / 10;
  const addedWeeks = added.map((task) => weekOfDay(season, Math.max(0, task.dueInDays)));
  const last = Math.max(season.team.totalWeeks, ...byWeek.keys());
  const weeks: FitWeek[] = [];
  for (let week = season.team.week; week <= last; week += 1) weeks.push({ week, hours: round(byWeek.get(week) ?? 0), added: round(addedByWeek.get(week) ?? 0), capacity });
  const limit = season.playbook.hoursPerWeek * 1.5;
  return {
    count: added.length,
    hours: round(added.reduce((sum, task) => sum + task.estimateMin / 60, 0)),
    firstWeek: addedWeeks.length ? Math.min(...addedWeeks) : season.team.week,
    lastWeek: addedWeeks.length ? Math.max(...addedWeeks) : season.team.week,
    weeks,
    over: weeks.filter((week) => week.hours > week.capacity),
    tight,
    heavy: [...byPerson.entries()]
      .filter(([, hours]) => hours > limit)
      .map(([key, hours]) => ({ memberId: key.split(":")[0]!, week: Number(key.split(":")[1]), hours: round(hours) }))
      .sort((a, b) => b.hours - a.hours),
  };
}

/** Every visible step nobody has planned, marked or skipped yet. */
export function missingPlays(season: Season): string[] {
  return coverage(season)
    .filter((entry) => entry.status === "missing")
    .map((entry) => entry.play.id);
}

export interface Queue {
  /** The one thing to do next, or null when the list is clear. */
  focus: Task | null;
  /** At most two after it. */
  then: Task[];
  /** Ready tasks kept out of sight until these are done. */
  later: number;
  /** Tasks waiting on someone else's work first. */
  waiting: number;
  /** Tasks in progress, which past the limit is a reason to finish before starting. */
  inProgress: number;
}

/**
 * The next thing for one person, and only two after it. Anything due within a day comes first,
 * then what is already started, then the earliest date, the critical path, priority, and the
 * quicker task when all else is equal. Tasks waiting on unfinished work stay out of the way, and
 * anything put off for now goes to the back.
 */
export function nextUp(season: Season, memberId: Id, putOff: Id[] = []): Queue {
  const openIds = new Set(season.tasks.filter(isOpen).map((task) => task.id));
  const mine = season.tasks.filter((task) => task.assigneeId === memberId && isOpen(task));
  const ready = mine.filter((task) => task.status !== "blocked" && !task.blockedBy.some((id) => openIds.has(id)));
  const critical = criticalPath(season);
  const later = new Set(putOff);
  const rank = (task: Task) => [later.has(task.id) ? 1 : 0, task.dueInDays <= 1 ? 0 : 1, task.status === "doing" ? 0 : 1, task.dueInDays, critical.has(task.milestoneId) ? 0 : 1, -task.priority, task.estimateMin];
  const sorted = [...ready].sort((a, b) => {
    const left = rank(a);
    const right = rank(b);
    for (let i = 0; i < left.length; i += 1) if (left[i] !== right[i]) return left[i]! - right[i]!;
    return a.key.localeCompare(b.key);
  });
  const then = sorted.slice(1, 1 + QUEUE_AFTER);
  return {
    focus: sorted[0] ?? null,
    then,
    later: Math.max(0, sorted.length - 1 - then.length),
    waiting: mine.length - ready.length,
    inProgress: mine.filter((task) => task.status === "doing").length,
  };
}

export interface AreaReadiness {
  area: AreaKey;
  points: number;
  total: number;
  done: number;
  planned: number;
  missing: number;
  late: number;
}

/** Steps done, planned and missing in each judged area, with the points the area carries. */
export function readiness(season: Season): AreaReadiness[] {
  const entries = coverage(season).filter((entry) => entry.status !== "skipped" && entry.play.id !== "race-day");
  return AREAS.map((area) => {
    const inArea = entries.filter((entry) => entry.play.area === area);
    return {
      area,
      points: AREA_POINTS[area],
      total: inArea.length,
      done: inArea.filter((entry) => entry.status === "done").length,
      planned: inArea.filter((entry) => entry.status === "planned").length,
      missing: inArea.filter((entry) => entry.status === "missing").length,
      late: inArea.filter((entry) => entry.late).length,
    };
  });
}

/** This week for one person and the team: what got finished, and what is still due before Sunday. */
export function weekProgress(season: Season, memberId: Id): { done: number; left: number; teamDone: number } {
  const daysLeft = 6 - weekday(season);
  return {
    done: season.tasks.filter((task) => task.assigneeId === memberId && task.doneWeek === season.team.week).length,
    left: season.tasks.filter((task) => task.assigneeId === memberId && isOpen(task) && task.dueInDays <= daysLeft).length,
    teamDone: season.tasks.filter((task) => task.doneWeek === season.team.week).length,
  };
}

/** The phase the team is in: the one holding the earliest unfinished step. */
export function currentPhase(season: Season): PhaseKey {
  const open = coverage(season)
    .filter((entry) => entry.status === "planned" || entry.status === "missing")
    .sort((a, b) => a.dueInDays - b.dueInDays);
  return open[0]?.play.phase ?? "race";
}

export interface SetupInput {
  stage: "starting" | "underway";
  eventName: string;
  /** Days from today. */
  daysOut: number;
  deadlineDaysOut: number;
  className: string;
  hoursPerWeek: number;
  stretch: boolean;
  /** Steps the team has already done. */
  done: string[];
}

/** Drops links to tasks and milestones that no longer exist, so no screen follows one to nothing. */
function withoutDanglingLinks(season: Season): Season {
  const tasks = new Set(season.tasks.map((task) => task.id));
  const milestones = new Set(season.milestones.map((milestone) => milestone.id));
  const alive = (link: { type: string; id: Id } | null) => !link || (link.type === "task" ? tasks.has(link.id) : link.type === "milestone" ? milestones.has(link.id) : true);
  const channels = season.channels.filter((channel) => alive(channel.linked));
  const channelIds = new Set(channels.map((channel) => channel.id));
  return {
    ...season,
    channels,
    messages: season.messages.filter((message) => channelIds.has(message.channelId)).map((message) => (alive(message.card) ? message : { ...message, card: null })),
    evidence: season.evidence.map((entry) => (alive(entry.linked) ? entry : { ...entry, linked: null })),
    activity: season.activity.map((entry) => (alive(entry.link) ? entry : { ...entry, link: null })),
  };
}

/**
 * A season set up from the playbook. A team starting out gets a whole plan drawn from its event
 * date; a team part of the way through keeps its own plan and gets the steps it is missing.
 * Either way, the steps already behind it are marked done and not planned again.
 */
export function buildSetup(season: Season, input: SetupInput): { season: Season; report: FitReport } {
  const dow = weekday(season);
  const daysOut = Math.max(7, Math.round(input.daysOut));
  const deadlineDaysOut = Math.min(daysOut, Math.max(MIN_LEAD_DAYS, Math.round(input.deadlineDaysOut)));
  const done = new Set(input.done.filter((id) => playById(id)));
  let next: Season = {
    ...season,
    team: { ...season.team, className: input.className, event: { name: input.eventName.trim() || season.team.event.name, daysOut, deadlineDaysOut, set: true } },
    playbook: { marks: {}, hoursPerWeek: Math.min(20, Math.max(1, Math.round(input.hoursPerWeek))), stage: input.stage, stretch: input.stretch },
  };

  // A season that was set up before is replaced when the team starts again, as the sheet warns. A
  // team's first setup replaces nothing: what it planned already, like the head start, and its
  // check-ins stay, and week 1 moves to this week only while nothing is planned against the old one.
  const first = season.team.event.set === false;
  const empty = season.tasks.length === 0 && season.milestones.length === 0;
  if (input.stage === "starting" && (!first || empty)) {
    const monday = new Date(todayDate(season).getTime() - dow * DAY);
    next = withoutDanglingLinks({
      ...next,
      team: { ...next.team, startDate: monday.toISOString().slice(0, 10), week: 1, totalWeeks: Math.floor((dow + daysOut) / 7) + 1 },
      ...(first ? {} : { tasks: [], milestones: [], checkins: [], activity: [] }),
    });
  } else {
    next = { ...next, team: { ...next.team, totalWeeks: Math.max(season.team.week, season.team.week + Math.floor((dow + daysOut) / 7)) } };
  }

  // Marks for what is behind the team, and the skips it chose before, kept.
  const marks: Season["playbook"]["marks"] = {};
  for (const [id, mark] of Object.entries(season.playbook.marks)) if (mark === "skip" && !done.has(id)) marks[id] = "skip";
  for (const id of done) if (!next.tasks.some((task) => task.playId === id)) marks[id] = "done";
  next = { ...next, playbook: { ...next.playbook, marks } };

  const planned = schedule(next, missingPlays(next));
  next = { ...next, tasks: [...next.tasks, ...planned.tasks], milestones: withScheduled(next.milestones, planned) };
  return { season: next, report: planned.report };
}

/** One step of the head start, with where the team stands on it. */
export interface HeadStartItem {
  play: Play;
  /** The day to aim for when it is planned now, in days from today. */
  day: number;
  status: PlayStatus;
  /** Its open task, when it is planned: who has it and when it is due. */
  task?: Task;
}

/** The head start as this team stands: each step, whether it is done, planned or still to put in. */
export function headStart(season: Season): HeadStartItem[] {
  const cover = coverageById(season);
  return HEAD_START.flatMap(({ id, day }) => {
    const entry = cover.get(id);
    if (!entry) return [];
    return [{ play: entry.play, day, status: entry.status, task: entry.tasks.find((task) => task.status !== "done") }];
  });
}

/** The days the head start aims for, by step, for `schedule`. */
export const HEAD_START_DAYS: Readonly<Record<string, number>> = Object.fromEntries(HEAD_START.map(({ id, day }) => [id, day]));
