/**
 * Shape of the Today screen (SPEC §4.2). T5 fills this from the database; until then the
 * example loader in `example.ts` produces it from strings in `src/messages/en.json`.
 */
export interface TodayTask {
  id: string;
  title: string;
  milestone: string;
  dueInDays: number;
  estimateMin: number;
}

export interface TodayBlocking {
  id: string;
  title: string;
  owner: string;
  waitsOn: string;
}

export interface TodayWarning {
  id: string;
  text: string;
}

export interface TodayData {
  team: string;
  week: number;
  event: { name: string; daysOut: number; deadlineDaysOut: number };
  tasks: TodayTask[];
  blocking: TodayBlocking[];
  warnings: TodayWarning[];
  chat: { unread: number; channel: string; latest: string };
  /** True while the screen shows example content rather than the team's own data. */
  example: boolean;
}
