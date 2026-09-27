import type { Id, Member, Milestone, Season, Task } from "@/lib/season/types";
import { isObserver } from "@/lib/season/roles";

/** Pure selectors over the season. Everything the screens compute lives here, not in components. */
export const OVERLOAD_HOURS_PER_WEEK = 6;
export const WORKLOAD_WINDOW_DAYS = 14;

export function memberById(season: Season, id: Id | null): Member | undefined {
  return id ? season.members.find((member) => member.id === id) : undefined;
}

export function milestoneById(season: Season, id: Id): Milestone | undefined {
  return season.milestones.find((milestone) => milestone.id === id);
}

export function taskById(season: Season, id: Id): Task | undefined {
  return season.tasks.find((task) => task.id === id);
}

export function tasksForMilestone(season: Season, milestoneId: Id): Task[] {
  return season.tasks.filter((task) => task.milestoneId === milestoneId);
}

export function isOpen(task: Task): boolean {
  return task.status !== "done";
}

/** Open tasks assigned to me, ordered by due date then priority (SPEC §4.2). */
export function nextTasksFor(season: Season, memberId: Id): Task[] {
  return season.tasks
    .filter((task) => task.assigneeId === memberId && isOpen(task))
    .sort((a, b) => a.dueInDays - b.dueInDays || b.priority - a.priority);
}

/**
 * Tasks assigned to others whose blockedBy includes one of my open tasks (SPEC §4.2). Only work
 * that is stuck or due within the workload window counts: a whole season planned ahead waits on
 * plenty, and saying so every morning would drown the waits that matter this fortnight.
 */
export function blockingFor(season: Season, memberId: Id): { task: Task; waitsOn: Task }[] {
  const mine = new Set(nextTasksFor(season, memberId).map((task) => task.id));
  const out: { task: Task; waitsOn: Task }[] = [];
  for (const task of season.tasks) {
    if (task.assigneeId === memberId || !isOpen(task)) continue;
    if (task.status !== "blocked" && task.dueInDays > WORKLOAD_WINDOW_DAYS) continue;
    const blocker = task.blockedBy.map((id) => taskById(season, id)).find((candidate) => candidate && mine.has(candidate.id));
    if (blocker) out.push({ task, waitsOn: blocker });
  }
  return out;
}

/** Milestone progress from its tasks: done over total, 1 when it has no tasks and is in the past. */
export function milestoneProgress(season: Season, milestone: Milestone): number {
  const tasks = tasksForMilestone(season, milestone.id);
  if (tasks.length === 0) return milestone.end < season.team.week ? 1 : 0;
  return tasks.filter((task) => task.status === "done").length / tasks.length;
}

/** Longest dependency chain by duration, as a set of milestone ids (SPEC §6). */
export function criticalPath(season: Season): Set<Id> {
  const byId = new Map(season.milestones.map((milestone) => [milestone.id, milestone]));
  const memo = new Map<Id, { length: number; next: Id | null }>();
  const longestFrom = (id: Id): { length: number; next: Id | null } => {
    const cached = memo.get(id);
    if (cached) return cached;
    const milestone = byId.get(id);
    if (!milestone) return { length: 0, next: null };
    const duration = milestone.end - milestone.start + 1 + milestone.bufferWeeks;
    let best: { length: number; next: Id | null } = { length: duration, next: null };
    for (const dep of milestone.dependsOn) {
      const chain = longestFrom(dep);
      if (chain.length + duration > best.length) best = { length: chain.length + duration, next: dep };
    }
    memo.set(id, best);
    return best;
  };
  let start: Id | null = null;
  let longest = -1;
  for (const milestone of season.milestones) {
    const chain = longestFrom(milestone.id);
    if (chain.length > longest) {
      longest = chain.length;
      start = milestone.id;
    }
  }
  const path = new Set<Id>();
  let cursor = start;
  while (cursor) {
    path.add(cursor);
    cursor = memo.get(cursor)?.next ?? null;
  }
  return path;
}

export interface WorkloadRow {
  member: Member;
  hours: number;
  tasks: Task[];
}

/** Open estimated hours per member for the next 14 days (SPEC §4.3). */
export function workload(season: Season): { rows: WorkloadRow[]; unassignedHours: number } {
  const inWindow = (task: Task) => isOpen(task) && task.dueInDays <= WORKLOAD_WINDOW_DAYS;
  const rows = season.members
    .filter((member) => !isObserver(member.role))
    .map((member) => {
      const tasks = season.tasks.filter((task) => task.assigneeId === member.id && inWindow(task));
      return { member, hours: Math.round((tasks.reduce((sum, task) => sum + task.estimateMin, 0) / 60) * 10) / 10, tasks };
    });
  const unassignedHours = Math.round((season.tasks.filter((task) => task.assigneeId === null && inWindow(task)).reduce((sum, task) => sum + task.estimateMin, 0) / 60) * 10) / 10;
  return { rows, unassignedHours };
}

/** Cash received and pledged against the target, and support in kind priced from sponsors who said yes. */
export function sponsorTotals(season: Season): { raised: number; pledged: number; target: number; inKind: number } {
  const sum = (stage: string) => season.sponsors.filter((sponsor) => sponsor.stage === stage).reduce((total, sponsor) => total + sponsor.amount, 0);
  const inKind = season.sponsors.filter((sponsor) => sponsor.stage === "received" || sponsor.stage === "pledged").reduce((total, sponsor) => total + (sponsor.inKindValue ?? 0), 0);
  return { raised: sum("received"), pledged: sum("pledged"), target: season.team.fundraisingTarget, inKind };
}

export function budgetTotals(season: Season): { planned: number; actual: number } {
  return season.budget.reduce((totals, line) => ({ planned: totals.planned + line.planned, actual: totals.actual + line.actual }), { planned: 0, actual: 0 });
}

/** Which checklist criteria have evidence, by sub-tag (SPEC §4.6). */
export function checklistCoverage(season: Season): { key: string; covered: { title: string; tag: string; has: boolean }[] }[] {
  const tags = new Set(Object.values(season.evidenceTags));
  return season.portfolios.map((portfolio) => ({ key: portfolio.key, covered: portfolio.criteria.map((criterion) => ({ ...criterion, has: tags.has(criterion.tag) })) }));
}

export function unreadTotal(season: Season): number {
  return season.channels.reduce((sum, channel) => sum + channel.unread, 0);
}

/** Days until a milestone's end, from the current week. */
export function daysUntilWeek(season: Season, week: number): number {
  return (week - season.team.week) * 7;
}

const DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Monday that week `week` starts on. */
export function weekStart(season: Season, week: number): Date {
  const start = new Date(`${season.team.startDate}T00:00:00Z`);
  return new Date(start.getTime() + (week - 1) * 7 * DAY);
}

export function todayDate(season: Season): Date {
  return new Date(`${season.team.today}T00:00:00Z`);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY);
}

/** "8 Oct" style, UTC so the example never shifts with the viewer's zone. */
export function shortDate(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

export function monthName(date: Date): string {
  return MONTHS[date.getUTCMonth()] ?? "";
}

/** Fractional week position of a date on the season axis (week 1 starts at 1.0). */
export function weekPosition(season: Season, date: Date): number {
  const start = weekStart(season, 1).getTime();
  return 1 + (date.getTime() - start) / (7 * DAY);
}

/** Open estimated hours per week for the whole season, from task due dates. */
export function hoursByWeek(season: Season): number[] {
  const weeks = Array.from({ length: season.team.totalWeeks }, () => 0);
  const today = todayDate(season);
  for (const task of season.tasks) {
    if (!isOpen(task)) continue;
    const due = addDays(today, task.dueInDays);
    const week = Math.min(season.team.totalWeeks, Math.max(1, Math.floor(weekPosition(season, due))));
    weeks[week - 1] = (weeks[week - 1] ?? 0) + task.estimateMin / 60;
  }
  return weeks;
}

/** Parse the example's "12 Sep" dates against the season's year. */
export function parseShortDate(season: Season, text: string): Date | null {
  const match = /^(\d{1,2}) ([A-Za-z]{3})$/.exec(text.trim());
  if (!match) return null;
  const month = MONTHS.indexOf(match[2]!);
  if (month < 0) return null;
  const start = new Date(`${season.team.startDate}T00:00:00Z`);
  const candidate = new Date(Date.UTC(start.getUTCFullYear(), month, Number(match[1])));
  // A season can cross New Year, so roll the year forward when the date lands before it started.
  if (candidate.getTime() < start.getTime() - 31 * DAY) return new Date(Date.UTC(start.getUTCFullYear() + 1, month, Number(match[1])));
  return candidate;
}

/** Evidence items per week per portfolio section, for the heat strip. */
export function evidenceByWeek(season: Season): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const portfolio of season.portfolios) out[portfolio.section] = Array.from({ length: season.team.totalWeeks }, () => 0);
  for (const entry of season.evidence) {
    const date = parseShortDate(season, entry.when);
    if (!date) continue;
    const week = Math.min(season.team.totalWeeks, Math.max(1, Math.floor(weekPosition(season, date))));
    const row = out[entry.section];
    if (row) row[week - 1] = (row[week - 1] ?? 0) + 1;
  }
  return out;
}

export interface BurnUpWeek {
  week: number;
  /** Tasks the plan says must be finished by the end of this week, counted from week one. */
  scope: number;
  /** Tasks actually finished by the end of this week. Only meaningful up to the current week. */
  done: number;
}

/** The week a task falls due in, from its due date in days. */
export function dueWeek(season: Season, task: Task): number {
  return season.team.week + Math.ceil(task.dueInDays / 7);
}

/**
 * A burn-up over the season: what the plan has committed to by each week against what is actually
 * finished. The gap between the two at today is the work owed; the step in the scope line is the
 * week the plan asks for most.
 */
export function burnUp(season: Season): BurnUpWeek[] {
  const weeks: BurnUpWeek[] = [];
  for (let week = 1; week <= season.team.totalWeeks; week += 1) {
    weeks.push({
      week,
      scope: season.tasks.filter((task) => dueWeek(season, task) <= week).length,
      done: season.tasks.filter((task) => task.doneWeek !== undefined && task.doneWeek <= week).length,
    });
  }
  return weeks;
}

/** A team that has not planned its season yet: no milestones and no tasks, so its dates are placeholders. */
export function isUnplanned(season: Season): boolean {
  // A new team can plan its head start before it has an event date; that does not set the season up.
  if (season.team.event.set === false) return true;
  return season.milestones.length === 0 && season.tasks.length === 0;
}
