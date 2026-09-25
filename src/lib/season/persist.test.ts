import { describe, expect, it } from "vitest";
import { blankSeason, teamPrefix } from "@/lib/season/blank";
import { exampleSeason } from "@/lib/season/example";
import { addDays, applyRows, diffSeasons, KINDS, SINGLE, seasonToChanges, type StoredRow } from "@/lib/season/persist";
import type { Season } from "@/lib/season/types";

/** What the server would hand back after storing these changes, numbered in the order written. */
function stored(changes: ReturnType<typeof diffSeasons>, from = 1): StoredRow[] {
  return changes.map((change, index) => ({ kind: change.kind, id: change.id, data: change.data, deleted: change.data === null, seq: from + index, createdSeq: from + index }));
}

const person = { id: "u-alex", name: "Alex", email: "alex@example.com", role: "manager" as const, job: "", joinedWeek: 1 };
function base(season: Season, today = season.team.today): Season {
  const blank = blankSeason({ team: { id: season.team.id, name: season.team.name, className: "development", inviteCode: season.team.inviteCode, fundraisingTarget: null }, members: season.members, me: season.me, today });
  return { ...blank, team: { ...blank.team, prefix: season.team.prefix } };
}
/** The season with the parts a reload rebuilds from the database rather than from records. */
const comparable = (season: Season) => ({ ...season, channels: season.channels.map((channel) => ({ ...channel, unread: 0 })) });

describe("storing a season", () => {
  it("writes every record and reads the same season back", () => {
    const season = exampleSeason();
    const back = applyRows(base(season), stored(seasonToChanges(season)));
    expect(comparable(back)).toEqual(comparable(season));
  });

  it("only writes what changed, and a removal as a removal", () => {
    const season = exampleSeason();
    const task = season.tasks[0]!;
    const next: Season = { ...season, tasks: [{ ...task, title: "Changed" }, ...season.tasks.slice(1)], trackRuns: season.trackRuns.slice(1) };
    const changes = diffSeasons(season, next);
    expect(changes).toEqual([
      { kind: "tasks", id: task.id, data: expect.objectContaining({ title: "Changed", _on: season.team.today }) },
      { kind: "trackRuns", id: season.trackRuns[0]!.id, data: null },
    ]);
    expect(diffSeasons(season, season)).toEqual([]);
  });

  it("moves day counts on by the days since they were written", () => {
    const season = exampleSeason();
    const later = addDays(season.team.today, 3);
    const back = applyRows(base(season, later), stored(seasonToChanges(season)));
    const task = season.tasks.find((entry) => entry.dueInDays > 5)!;
    expect(back.tasks.find((entry) => entry.id === task.id)?.dueInDays).toBe(task.dueInDays - 3);
    expect(back.trackRuns[0]!.daysAgo).toBe(season.trackRuns[0]!.daysAgo + 3);
    expect(back.team.event.daysOut).toBe(season.team.event.daysOut - 3);
  });

  it("keeps lists in the order they were made, newest first where the app keeps them so", () => {
    const season = exampleSeason();
    const back = applyRows(base(season), stored(seasonToChanges(season)));
    expect(back.trackRuns.map((run) => run.id)).toEqual(season.trackRuns.map((run) => run.id));
    expect(back.messages.map((message) => message.id)).toEqual(season.messages.map((message) => message.id));
    const run = { ...season.trackRuns[0]!, id: "tr-new", timeS: 1.19 };
    const added = applyRows(back, stored([{ kind: "trackRuns", id: run.id, data: { ...run } }], 10_000));
    expect(added.trackRuns[0]!.id).toBe("tr-new");
  });

  it("leaves alone what is still being saved", () => {
    const season = exampleSeason();
    const task = season.tasks[0]!;
    const incoming = stored([{ kind: "tasks", id: task.id, data: { ...task, title: "From elsewhere" } }]);
    expect(applyRows(season, incoming, (kind, id) => kind === "tasks" && id === task.id).tasks[0]!.title).toBe(task.title);
    expect(applyRows(season, incoming).tasks[0]!.title).toBe("From elsewhere");
  });

  it("never stores how much of a channel one person has read", () => {
    const season = exampleSeason();
    const channels = seasonToChanges(season).filter((change) => change.kind === "channels");
    expect(channels.every((change) => change.data?.unread === 0)).toBe(true);
  });

  it("stores one value per single kind, under one id, and only known kinds", () => {
    const changes = seasonToChanges(exampleSeason());
    for (const change of changes) expect(KINDS).toContain(change.kind);
    expect(changes.filter((change) => change.kind === "race")).toEqual([{ kind: "race", id: SINGLE, data: expect.objectContaining({ targetS: 1.15 }) }]);
    for (const kind of KINDS) expect(kind).toMatch(/^[a-z][a-zA-Z]{1,31}$/);
  });
});

describe("a new team", () => {
  it("starts with its people and nothing made up", () => {
    const season = blankSeason({ team: { id: "t", name: "North Star Racing", className: "entry", inviteCode: "ABCDEF", fundraisingTarget: null }, members: [person], me: person.id, today: "2026-09-24" });
    expect(season.team.prefix).toBe("NSR");
    expect(season.team.startDate).toBe("2026-09-21");
    expect(season.team.week).toBe(1);
    expect([season.tasks, season.versions, season.trackRuns, season.messages].every((list) => list.length === 0)).toBe(true);
    expect(season.channels.map((channel) => channel.name)).toEqual(["general", "design", "manufacturing", "marketing"]);
  });

  it("remembers that its event date was set, across a reload", () => {
    const blank = blankSeason({ team: { id: "t", name: "North Star Racing", className: "entry", inviteCode: "ABCDEF", fundraisingTarget: null }, members: [person], me: person.id, today: "2026-09-24" });
    expect(blank.team.event.set).toBe(false);
    const setUp: Season = { ...blank, team: { ...blank.team, event: { ...blank.team.event, daysOut: 90, deadlineDaysOut: 70, set: true } } };
    const back = applyRows(blank, stored(diffSeasons(blank, setUp)));
    expect(back.team.event).toEqual({ name: blank.team.event.name, daysOut: 90, deadlineDaysOut: 70, set: true });
  });

  it("makes a prefix from any name", () => {
    expect(teamPrefix("Falcon Racing")).toBe("FR");
    expect(teamPrefix("Apex")).toBe("AP");
    expect(teamPrefix("Équipe Ω")).toBe("EQ");
  });
});
