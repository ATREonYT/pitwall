import { messages } from "@/lib/messages";
import type { TodayData } from "@/lib/today/types";

/** Example content for the Today screen until season setup (T4) and Today (T5) land. */
export function exampleToday(): TodayData {
  const d = messages.demo.today;
  return {
    team: d.team,
    week: d.week,
    event: { ...d.event },
    tasks: d.tasks.map((task) => ({ ...task })),
    blocking: d.blocking.map((item) => ({ ...item })),
    warnings: d.warnings.map((item) => ({ ...item })),
    chat: { ...d.chat },
    example: true,
  };
}
