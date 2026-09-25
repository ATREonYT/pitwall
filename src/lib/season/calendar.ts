/**
 * Everything a team has to be somewhere for, on one axis: milestones, task due dates, workshop
 * bookings, exam blackouts, the event itself and the deadline before it. A plan you read in weeks
 * is a plan nobody checks on a Tuesday morning, so all of it is resolved to real days here and the
 * screens only have to draw it.
 *
 * Dates are UTC throughout, matching derive.ts, so the example never shifts with the reader's zone.
 */
import { addDays, memberById, milestoneById, parseShortDate, todayDate, weekStart } from "@/lib/season/derive";
import type { Blackout, Id, LinkRef, Season } from "@/lib/season/types";
import { messages } from "@/lib/messages";

export type EntryKind = "milestone" | "task" | "booking" | "blackout" | "event" | "deadline" | "post";

export interface CalendarEntry {
  id: string;
  kind: EntryKind;
  title: string;
  /** The day it lands on. Midnight UTC, always. */
  date: Date;
  /** Set when it runs over more than one day. */
  until?: Date;
  ownerId: Id | null;
  /** Empty when nobody has it, which is itself worth seeing. */
  ownerName: string;
  /** A time of day for the things that have one. */
  time?: string;
  detail?: string;
  link: LinkRef | null;
  done: boolean;
  /** On the critical path, or the exam week you cannot move. */
  heavy: boolean;
  /**
   * Whether its state is actually known. A milestone with no tasks under it has told us nothing,
   * so it must not be counted late: saying so would contradict the overdue figure on Today, and
   * one of the two would be wrong.
   */
  judged: boolean;
}

const DAY = 86_400_000;
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const WEEKDAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** The same day written the same way everywhere, and safe to use as a key. */
export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function startOfDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function sameDay(a: Date, b: Date): boolean {
  return dayKey(a) === dayKey(b);
}

/** Monday first, because a school week is. */
export function weekdayName(date: Date, short = false): string {
  const index = (date.getUTCDay() + 6) % 7;
  return (short ? WEEKDAYS_SHORT : WEEKDAYS)[index] ?? "";
}

export function isWeekend(date: Date): boolean {
  return date.getUTCDay() === 0 || date.getUTCDay() === 6;
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY);
}

/** A time of day from the hour a booking starts, in the 24 hour clock the rest of the app uses. */
function clock(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function owner(season: Season, id: Id | null): { ownerId: Id | null; ownerName: string } {
  const member = memberById(season, id);
  return { ownerId: member?.id ?? null, ownerName: member?.name ?? "" };
}

/**
 * Everything on the season, as days. Milestones land on the day they are due rather than smeared
 * across their span: a span tells you when to worry, a date tells you when to turn up.
 */
export function calendarEntries(season: Season, blackouts: Blackout[] = []): CalendarEntry[] {
  const today = todayDate(season);
  const entries: CalendarEntry[] = [];

  for (const milestone of season.milestones) {
    // The end of the week it finishes in, because that is the promise being made.
    const date = startOfDay(addDays(weekStart(season, milestone.end), 4));
    const tasks = season.tasks.filter((task) => task.milestoneId === milestone.id);
    const done = tasks.length > 0 && tasks.every((task) => task.status === "done");
    entries.push({
      id: `m:${milestone.id}`,
      kind: "milestone",
      title: milestone.title,
      date,
      until: milestone.point ? undefined : startOfDay(weekStart(season, milestone.start)),
      ...owner(season, milestone.ownerId),
      detail: milestone.ownerRole,
      link: { type: "milestone", id: milestone.id },
      done,
      heavy: milestone.critical,
      judged: tasks.length > 0,
    });
  }

  for (const task of season.tasks) {
    if (task.status === "done") continue;
    entries.push({
      id: `t:${task.id}`,
      kind: "task",
      title: task.title,
      date: startOfDay(addDays(today, task.dueInDays)),
      ...owner(season, task.assigneeId),
      detail: milestoneById(season, task.milestoneId)?.title,
      link: { type: "task", id: task.id },
      done: false,
      heavy: task.priority >= 3 || task.status === "blocked",
      judged: true,
    });
  }

  for (const booking of season.bookings) {
    entries.push({
      id: `b:${booking.id}`,
      kind: "booking",
      title: booking.label,
      date: startOfDay(addDays(weekStart(season, booking.week), booking.day)),
      ...owner(season, booking.memberId),
      time: clock(booking.startHour),
      detail: booking.machine,
      link: null,
      done: false,
      heavy: false,
      judged: false,
    });
  }

  for (const blackout of blackouts) {
    const from = parseShortDate(season, blackout.from);
    const to = parseShortDate(season, blackout.to);
    if (!from) continue;
    entries.push({
      id: `x:${blackout.id}`,
      kind: "blackout",
      title: blackout.reason,
      date: startOfDay(from),
      until: to ? startOfDay(to) : undefined,
      ownerId: null,
      ownerName: "",
      link: null,
      done: false,
      heavy: true,
      judged: false,
    });
  }

  for (const post of season.marketing.posts) {
    if (post.status === "posted") continue;
    entries.push({
      id: `p:${post.id}`,
      kind: "post",
      title: post.title,
      date: startOfDay(addDays(today, post.dayOffset)),
      ...owner(season, post.ownerId),
      detail: season.marketing.channels.find((channel) => channel.id === post.channelId)?.name,
      link: null,
      done: false,
      heavy: false,
      judged: false,
    });
  }

  // A new team's event is a placeholder until the season is set up: no made-up dates on its calendar.
  if (season.team.event.set !== false) {
    entries.push({
      id: "e:deadline",
      kind: "deadline",
      // Its own name: two entries both called "Regional final" read as the same day twice.
      title: messages.screens.plan.calendar.deadlineTitle,
      detail: season.team.event.name,
      date: startOfDay(addDays(today, season.team.event.deadlineDaysOut)),
      ...owner(season, season.me),
      link: null,
      done: false,
      heavy: true,
      judged: false,
    });
    entries.push({
      id: "e:event",
      kind: "event",
      title: season.team.event.name,
      date: startOfDay(addDays(today, season.team.event.daysOut)),
      ownerId: null,
      ownerName: "",
      link: null,
      done: false,
      heavy: true,
      judged: false,
    });
  }

  return entries.sort((a, b) => a.date.getTime() - b.date.getTime() || a.kind.localeCompare(b.kind));
}

export function byDay(entries: CalendarEntry[]): Map<string, CalendarEntry[]> {
  const map = new Map<string, CalendarEntry[]>();
  for (const entry of entries) {
    const key = dayKey(entry.date);
    map.set(key, [...(map.get(key) ?? []), entry]);
  }
  return map;
}

/**
 * What lands tomorrow, which is the reminder worth having: today is too late to start anything and
 * a week out is too far away to act on.
 */
export function dueTomorrow(entries: CalendarEntry[], today: Date): CalendarEntry[] {
  const target = dayKey(addDays(startOfDay(today), 1));
  return entries.filter((entry) => !entry.done && dayKey(entry.date) === target && entry.kind !== "blackout");
}

/**
 * Tasks past their day and still open. Deliberately only tasks: a milestone running behind is
 * already said better by the warnings engine ("CAD freeze is inside its buffer with work still
 * open"), and counting it here as well would sit a second, larger number beside the overdue figure
 * on Today under the same word. One number per idea.
 */
export function overdue(entries: CalendarEntry[], today: Date): CalendarEntry[] {
  const start = startOfDay(today).getTime();
  return entries.filter((entry) => entry.kind === "task" && entry.judged && !entry.done && entry.date.getTime() < start);
}

/**
 * Six Monday-first weeks covering the month, so the grid never changes height as you page through
 * it and the eye can stay where it was.
 */
export function monthMatrix(month: Date): Date[][] {
  const first = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const start = addDays(first, -lead);
  return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)));
}

export function addMonths(month: Date, delta: number): Date {
  return new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + delta, 1));
}
