import { OVERLOAD_HOURS_PER_WEEK, daysUntilWeek, isOpen, memberById, milestoneById, milestoneProgress, tasksForMilestone, workload } from "@/lib/season/derive";
import type { Id, Season } from "@/lib/season/types";
import { isObserver } from "@/lib/season/roles";

export type WarningKind = "overdue_task" | "unowned_milestone_task" | "stale_task" | "overloaded_member" | "cnc_after_buffer" | "deadline_inside_buffer" | "no_checkin";

export interface Warning {
  id: string;
  kind: WarningKind;
  /** Values for the message template in en.json. */
  values: Record<string, string | number>;
  /** Where "show me" goes. */
  link: { href: string; taskId?: Id };
}

/** SPEC §7.2 warnings, computed on read from the season. Order: most urgent first. */
export function warnings(season: Season): Warning[] {
  const out: Warning[] = [];
  const week = season.team.week;

  for (const task of season.tasks) {
    if (isOpen(task) && task.dueInDays < 0) out.push({ id: `overdue:${task.id}`, kind: "overdue_task", values: { key: task.key, title: task.title, days: -task.dueInDays }, link: { href: "/app/plan?tab=board", taskId: task.id } });
  }

  for (const milestone of season.milestones) {
    const days = daysUntilWeek(season, milestone.end);
    const unowned = tasksForMilestone(season, milestone.id).filter((task) => isOpen(task) && task.assigneeId === null);
    if (days <= 21 && days >= -7 && unowned.length > 0) out.push({ id: `unowned:${milestone.id}`, kind: "unowned_milestone_task", values: { milestone: milestone.title, days: Math.max(days, 0), count: unowned.length }, link: { href: "/app/plan?tab=board&filter=unassigned" } });
  }

  for (const task of season.tasks) {
    if (task.status === "doing" && task.idleDays >= 7) out.push({ id: `stale:${task.id}`, kind: "stale_task", values: { key: task.key, title: task.title, days: task.idleDays }, link: { href: "/app/plan?tab=board", taskId: task.id } });
  }

  for (const row of workload(season).rows) {
    const perWeek = row.hours / 2;
    if (perWeek > OVERLOAD_HOURS_PER_WEEK) out.push({ id: `overload:${row.member.id}`, kind: "overloaded_member", values: { name: row.member.name, hours: row.hours, limit: OVERLOAD_HOURS_PER_WEEK }, link: { href: "/app/plan?tab=workload" } });
  }

  const machining = season.milestones.find((milestone) => milestone.title.toLowerCase().startsWith("machining"));
  if (machining) {
    const limit = machining.start + machining.bufferWeeks;
    for (const booking of season.bookings) {
      if (booking.machine.toLowerCase().includes("cnc") && booking.week > limit) out.push({ id: `cnc:${booking.id}`, kind: "cnc_after_buffer", values: { week: booking.week, limit }, link: { href: "/app/car?tab=workshop" } });
    }
  }

  for (const milestone of season.milestones) {
    if (milestone.point || milestone.bufferWeeks === 0) continue;
    const insideBuffer = week > milestone.end - milestone.bufferWeeks && week <= milestone.end + milestone.bufferWeeks;
    if (insideBuffer && milestoneProgress(season, milestone) < 1) out.push({ id: `buffer:${milestone.id}`, kind: "deadline_inside_buffer", values: { milestone: milestone.title }, link: { href: "/app/plan?tab=timeline" } });
  }

  for (const member of season.members) {
    if (isObserver(member.role)) continue;
    // Someone two weeks into the team has had two check-ins to miss; before that, nothing is late.
    if (week - member.joinedWeek < 2) continue;
    const recent = season.checkins.some((checkin) => checkin.memberId === member.id && checkin.week >= week - 2);
    if (!recent) out.push({ id: `checkin:${member.id}`, kind: "no_checkin", values: { name: member.name }, link: { href: "/app/team" } });
  }

  const order: WarningKind[] = ["overdue_task", "cnc_after_buffer", "deadline_inside_buffer", "unowned_milestone_task", "overloaded_member", "stale_task", "no_checkin"];
  return out.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

/** Convenience for screens: the milestone a task belongs to and its owner, resolved. */
export function describeTask(season: Season, taskId: Id): { milestone: string; owner: string } {
  const task = season.tasks.find((entry) => entry.id === taskId);
  if (!task) return { milestone: "", owner: "" };
  return { milestone: milestoneById(season, task.milestoneId)?.title ?? "", owner: memberById(season, task.assigneeId)?.name ?? "" };
}
