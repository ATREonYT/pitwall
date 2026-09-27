import { fill, messages } from "@/lib/messages";

const MONTHS = messages.workspace.when.months;
const pad = (value: number) => String(value).padStart(2, "0");

/** "24 Sep": the day something happened, in the person's own calendar, as the app writes dates. */
export function dayLabel(date = new Date()): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** "09:12": the time of day something happened. */
export function clockLabel(date = new Date()): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** How long ago something happened, in the words people use: "just now", "20 min ago", "yesterday". */
export function agoLabel(at: number, now = Date.now()): string {
  const g = messages.workspace.ago;
  const minutes = Math.max(0, Math.round((now - at) / 60_000));
  if (minutes < 1) return g.now;
  if (minutes < 60) return fill(g.minutes, { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? g.hour : fill(g.hours, { count: hours });
  const days = Math.round(hours / 24);
  return days === 1 ? g.yesterday : fill(g.days, { count: days });
}
