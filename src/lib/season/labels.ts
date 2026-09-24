import { messages } from "@/lib/messages";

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
