import type { Id, Member, Milestone, Season, Task } from "@/lib/season/types";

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

/** Tasks assigned to others whose blockedBy includes one of my open tasks (SPEC §4.2). */
export function blockingFor(season: Season, memberId: Id): { task: Task; waitsOn: Task }[] {
  const mine = new Set(nextTasksFor(season, memberId).map((task) => task.id));
  const out: { task: Task; waitsOn: Task }[] = [];
  for (const task of season.tasks) {
    if (task.assigneeId === memberId || !isOpen(task)) continue;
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
    .filter((member) => member.role !== "teacher")
    .map((member) => {
      const tasks = season.tasks.filter((task) => task.assigneeId === member.id && inWindow(task));
      return { member, hours: Math.round((tasks.reduce((sum, task) => sum + task.estimateMin, 0) / 60) * 10) / 10, tasks };
    });
  const unassignedHours = Math.round((season.tasks.filter((task) => task.assigneeId === null && inWindow(task)).reduce((sum, task) => sum + task.estimateMin, 0) / 60) * 10) / 10;
  return { rows, unassignedHours };
}

export function sponsorTotals(season: Season): { raised: number; pledged: number; target: number } {
  const sum = (stage: string) => season.sponsors.filter((sponsor) => sponsor.stage === stage).reduce((total, sponsor) => total + sponsor.amount, 0);
  return { raised: sum("received"), pledged: sum("pledged"), target: season.team.fundraisingTarget };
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
