import { fill, messages } from "@/lib/messages";

const DAY = 86_400_000;
const w = messages.workspace.when;

/** Whole days between a moment and now, by the calendar rather than 24-hour blocks: 0 is today. */
export function daysAgoOf(at: number, now = Date.now()): number {
  const day = (ms: number) => {
    const date = new Date(ms);
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;
  };
  return Math.max(0, Math.round(day(now) - day(at)));
}

/** A moment in the words the workspace uses: minutes and hours today, then days, then the date. */
export function whenText(at: number, now = Date.now()): string {
  const minutes = Math.floor((now - at) / 60_000);
  if (minutes < 1) return w.now;
  const days = daysAgoOf(at, now);
  if (days === 0) return minutes < 60 ? fill(w.minutes, { count: minutes }) : fill(w.hours, { count: Math.floor(minutes / 60) });
  if (days === 1) return w.yesterday;
  if (days < 14) return fill(w.days, { count: days });
  const date = new Date(at);
  return `${date.getDate()} ${w.months[date.getMonth()]}`;
}
