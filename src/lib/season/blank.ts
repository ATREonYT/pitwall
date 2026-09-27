import { exampleSeason } from "@/lib/season/example";
import { addDays, seasonWeek } from "@/lib/season/persist";
import type { Member, Season } from "@/lib/season/types";
import { NO_TEAM_RULES } from "@/lib/spec/team";
import { BLANK_IDENTITY, BLANK_PITCH } from "@/lib/pitch/model";
import { BLANK_COVER } from "@/lib/season/jobs";

/** Today in the person's own calendar, as an ISO date. */
export function localToday(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Two or three capitals from the team's name for task keys, like FR for Falcon Racing. */
export function teamPrefix(name: string): string {
  const words = name
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const initials = words.map((word) => word[0]!.toUpperCase()).join("");
  if (initials.length >= 2) return initials.slice(0, 3);
  const letters = (words[0] ?? "").toUpperCase();
  return letters.length >= 2 ? letters.slice(0, 2) : "TM";
}

const CLASS_NAMES: Record<string, string> = { entry: "Entry", development: "Development", professional: "Professional" };

export interface BlankInput {
  team: { id: string; name: string; className: string; inviteCode: string; fundraisingTarget: number | null };
  members: Member[];
  me: string;
  /** ISO date; the person's own today unless a test says otherwise. */
  today?: string;
}

/**
 * A new team's workspace before anything is in it: the team, its people, the usual channels, the
 * budget lines and the portfolio checklists, and nothing made up. The season's dates wait for
 * the team to set them from the playbook; until then the event sits at a placeholder distance
 * that the setup replaces.
 */
export function blankSeason({ team, members, me, today = localToday() }: BlankInput): Season {
  const sample = exampleSeason();
  const monday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const daysOut = 120;
  const totalWeeks = Math.floor(daysOut / 7) + 1;
  return {
    team: {
      id: team.id,
      name: team.name,
      prefix: teamPrefix(team.name),
      className: CLASS_NAMES[team.className] ?? team.className,
      inviteCode: team.inviteCode,
      event: { name: sample.team.event.name, daysOut, deadlineDaysOut: daysOut - 14, set: false },
      startDate: monday,
      today,
      week: seasonWeek(monday, today, totalWeeks),
      totalWeeks,
      fundraisingTarget: team.fundraisingTarget ?? 0,
    },
    me,
    members,
    milestones: [],
    tasks: [],
    versions: [],
    runs: [],
    trackRuns: [],
    starts: [],
    race: { targetS: 1.2 },
    build: { versionId: "", parts: [] },
    buildLog: [],
    sessions: [],
    bookings: [],
    sponsors: [],
    budget: sample.budget.map((line) => ({ key: line.key, planned: 0, actual: 0 })),
    evidence: [],
    channels: sample.channels.filter((channel) => channel.kind === "channel").map((channel) => ({ ...channel, unread: 0 })),
    messages: [],
    risks: [],
    checkins: [],
    activity: [],
    comments: [],
    specRecords: [],
    // The checklists are the judges' criteria; the page limits come from the team's rules, not the sample's.
    portfolios: sample.portfolios.map((portfolio) => ({ ...portfolio, pages: 0, draftPages: 0 })),
    exports: [],
    evidenceTags: {},
    marketing: { objectives: [], channels: [], posts: [], cadence: sample.marketing.cadence },
    teacherInvites: [],
    blackouts: [],
    playbook: { marks: {}, hoursPerWeek: 5, stage: "starting", stretch: false },
    trackDays: [],
    aero: [],
    frictionTests: [],
    measurements: [],
    cars: [],
    deliverables: [],
    handbook: [],
    preEvent: [],
    rules: NO_TEAM_RULES,
    talk: [],
    rehearsals: [],
    questions: [],
    standItems: [],
    packing: [],
    pitch: BLANK_PITCH,
    identity: BLANK_IDENTITY,
    cover: BLANK_COVER,
    wheelChanges: [],
  };
}
