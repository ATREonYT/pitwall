import { duration } from "@/lib/build/model";
import { fill, messages } from "@/lib/messages";

const t = messages.build.time;

/** "2 h 40 min", "3 h", "45 min". */
export function formatMinutes(minutes: number): string {
  const { hours, minutes: rest } = duration(Math.round(minutes));
  if (hours === 0) return fill(t.m, { minutes: rest });
  return rest === 0 ? fill(t.h, { hours }) : fill(t.hm, { hours, minutes: rest });
}
