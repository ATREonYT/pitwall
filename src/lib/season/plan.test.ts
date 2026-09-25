import { describe, expect, it, vi } from "vitest";

// The sample season rides the real calendar, and its exam week and its members' room with it, so
// which person a step lands on changes with the day of the week. The clock is held on one
// Wednesday, before the season is built, so these read the same every day.
vi.hoisted(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-09-23T12:00:00Z"));
});

import { messages } from "@/lib/messages";
import { parseShortDate, todayDate } from "@/lib/season/derive";
import { exampleSeason } from "@/lib/season/example";
import { AREAS, PHASES, PLAYS, playById } from "@/lib/season/playbook";
import { MIN_LEAD_DAYS, QUEUE_AFTER, buildSetup, compression, coverage, hoursByWeekFor, memberForRole, missingPlays, nextUp, readiness, schedule, weekProgress } from "@/lib/season/plan";
import type { Season } from "@/lib/season/types";

const DAY = 86_400_000;
const status = (season: Season, id: string) => coverage(season).find((entry) => entry.play.id === id)?.status;

describe("the playbook", () => {
  it("lists every step after the steps it waits on, once, with its words", () => {
    const seen = new Set<string>();
    const copy = messages.playbook.plays as Record<string, { title: string; done: string; why: string }>;
    for (const play of PLAYS) {
      expect(seen.has(play.id)).toBe(false);
      for (const before of play.after) expect(seen.has(before), `${play.id} waits on ${before}`).toBe(true);
      seen.add(play.id);
      expect(PHASES).toContain(play.phase);
      expect(AREAS).toContain(play.area);
      expect(copy[play.id]?.title, play.id).toBeTruthy();
      expect(copy[play.id]?.done, play.id).toBeTruthy();
      expect(copy[play.id]?.why, play.id).toBeTruthy();
    }
    expect(Object.keys(copy).sort()).toEqual([...seen].sort());
  });
});

describe("coverage", () => {
  it("reads the sample team's season: done by task or mark, planned by task, milestone or the event, and missing", () => {
    const season = exampleSeason();
    expect(status(season, "project-charter")).toBe("done");
    expect(status(season, "team-roles")).toBe("done");
    expect(status(season, "cfd")).toBe("planned");
    expect(status(season, "cad-freeze")).toBe("planned");
    expect(status(season, "race-day")).toBe("planned");
    expect(status(season, "renders")).toBe("missing");
    // Stretch steps stay out of sight until the team asks for them.
    expect(status(season, "outreach")).toBeUndefined();
    expect(status({ ...season, playbook: { ...season.playbook, stretch: true } }, "outreach")).toBe("missing");
  });

  it("counts each area's steps once", () => {
    for (const area of readiness(exampleSeason())) expect(area.done + area.planned + area.missing).toBe(area.total);
  });

  it("squeezes a short season and leaves a long one alone", () => {
    const season = exampleSeason();
    expect(compression(season)).toBeGreaterThan(0.6);
    expect(compression(season)).toBeLessThan(0.75);
    expect(compression({ ...season, team: { ...season.team, event: { ...season.team.event, daysOut: 400 } } })).toBe(1);
  });
});

describe("schedule", () => {
  const season = exampleSeason();
  const ids = missingPlays(season);
  const { tasks, milestones, report } = schedule(season, ids);
  const byPlay = new Map(tasks.map((task) => [task.playId!, task]));

  it("plans every missing step once, with new keys after the team's last", () => {
    expect(tasks.map((task) => task.playId).sort()).toEqual([...ids].sort());
    expect(new Set(tasks.map((task) => task.id)).size).toBe(tasks.length);
    expect(tasks[0]!.key).toBe("FR-21");
    expect(report.count).toBe(tasks.length);
  });

  it("dates each step inside the season, after the steps it waits on, never in an exam week", () => {
    const { daysOut, deadlineDaysOut } = season.team.event;
    const today = todayDate(season).getTime();
    const exams = season.blackouts.map((blackout) => [parseShortDate(season, blackout.from)!, parseShortDate(season, blackout.to)!].map((date) => Math.round((date.getTime() - today) / DAY)));
    for (const task of tasks) {
      const play = playById(task.playId!)!;
      expect(task.dueInDays, task.playId).toBeGreaterThanOrEqual(MIN_LEAD_DAYS);
      if (play.weeksBefore >= 0) expect(task.dueInDays, task.playId).toBeLessThanOrEqual(play.anchor === "event" ? daysOut : deadlineDaysOut);
      for (const before of play.after) {
        const earlier = byPlay.get(before) ?? season.tasks.find((entry) => entry.playId === before && entry.status !== "done");
        if (earlier) expect(task.dueInDays, `${task.playId} after ${before}`).toBeGreaterThan(earlier.dueInDays);
      }
      for (const [from, to] of exams) expect(task.dueInDays >= from! && task.dueInDays <= to!, task.playId).toBe(false);
    }
  });

  it("wires each step to the open work it waits on", () => {
    expect(byPlay.get("proofread")!.blockedBy).toEqual(expect.arrayContaining([byPlay.get("de-portfolio")!.id, "t-11", "t-12", "t-13"]));
    expect(byPlay.get("finish-paint")!.blockedBy).toContain("t-5");
  });

  it("files steps under the team's own milestones and draws the missing phases", () => {
    expect(byPlay.get("finish-paint")!.milestoneId).toBe("m-cars");
    expect(milestones.map((milestone) => milestone.phase).sort()).toEqual(["present", "race"]);
    const known = new Set([...season.milestones, ...milestones].map((milestone) => milestone.id));
    for (const task of tasks) expect(known.has(task.milestoneId)).toBe(true);
    // The team's own milestones keep their dates.
    expect(season.milestones).toEqual(exampleSeason().milestones);
  });

  it("gives steps to the person whose job it is while they have room", () => {
    expect(byPlay.get("drawings")!.assigneeId).toBe("u-noa");
    expect(byPlay.get("de-portfolio")!.assigneeId).toBe("u-noa");
    expect(byPlay.get("assemble")!.assigneeId).toBe("u-maya");
    expect(byPlay.get("enterprise-portfolio")!.assigneeId).toBe("u-dan");
  });

  it("reports the hours against what the team has, week by week", () => {
    expect(report.weeks[0]!.week).toBe(season.team.week);
    expect(report.weeks.every((week) => week.capacity === 24)).toBe(true);
    expect(report.over.every((week) => week.hours > week.capacity)).toBe(true);
    const total = report.weeks.reduce((sum, week) => sum + week.hours, 0);
    const open = [...season.tasks.filter((task) => task.status !== "done"), ...tasks].reduce((sum, task) => sum + task.estimateMin / 60, 0);
    expect(Math.abs(total - open)).toBeLessThan(0.5);
  });

  it("spreads a task's hours over the days it takes, not the day it is due", () => {
    const spread = hoursByWeekFor(season, 20, 12);
    expect([...spread.values()].reduce((sum, hours) => sum + hours, 0)).toBeCloseTo(12);
    expect(spread.size).toBeGreaterThan(1);
  });

  it("catches up steps whose date has gone at a pace the team can keep", () => {
    const behind: Season = { ...season, playbook: { ...season.playbook, marks: {} }, tasks: season.tasks.filter((task) => task.playId !== "project-charter") };
    const early = schedule(behind, ["team-roles", "read-rules", "register", "project-charter", "season-plan", "meeting-rhythm", "risk-register", "team-identity", "budget"]).tasks;
    expect(early.every((task) => task.dueInDays >= MIN_LEAD_DAYS)).toBe(true);
    expect(new Set(early.map((task) => task.dueInDays)).size).toBeGreaterThan(3);
  });
});

describe("nextUp", () => {
  it("shows one thing, then two, and keeps the rest out of sight", () => {
    const season = exampleSeason();
    const queue = nextUp(season, "u-alex");
    expect(queue.focus?.key).toBe("FR-12");
    expect(queue.then.map((task) => task.key)).toEqual(["FR-14"]);
    // FR-10 waits on Noa's CFD run, so it is not Alex's to start yet.
    expect(queue.waiting).toBe(1);

    const busy: Season = { ...season, tasks: season.tasks.map((task) => (task.status === "done" ? task : { ...task, assigneeId: "u-alex", status: "todo", blockedBy: [] })) };
    const full = nextUp(busy, "u-alex");
    expect(full.then).toHaveLength(QUEUE_AFTER);
    expect(full.later).toBe(busy.tasks.filter((task) => task.status !== "done").length - 1 - QUEUE_AFTER);
  });

  it("puts urgent work first, then what is started, and anything put off last", () => {
    const season = exampleSeason();
    expect(nextUp(season, "u-alex", ["t-1"]).focus?.key).toBe("FR-14");
    const started: Season = { ...season, tasks: season.tasks.map((task) => (task.id === "t-2" ? { ...task, status: "doing", dueInDays: 5 } : task)) };
    expect(nextUp(started, "u-alex").focus?.key).toBe("FR-12");
    const calm: Season = { ...started, tasks: started.tasks.map((task) => (task.id === "t-1" ? { ...task, dueInDays: 4 } : task)) };
    expect(nextUp(calm, "u-alex").focus?.key).toBe("FR-14");
  });

  it("tells a person what they finished this week", () => {
    const season = exampleSeason();
    const done: Season = { ...season, tasks: season.tasks.map((task) => (task.id === "t-1" ? { ...task, status: "done", doneWeek: season.team.week } : task)) };
    expect(weekProgress(done, "u-alex").done).toBe(1);
    expect(weekProgress(done, "u-alex").teamDone).toBe(1);
  });
});

describe("memberForRole", () => {
  it("matches jobs to roles, and does not take a graphic designer for a design engineer", () => {
    const season = exampleSeason();
    expect(memberForRole(season, "graphics")?.id).toBe("u-dan");
    expect(memberForRole(season, "design")?.id).toBe("u-noa");
    expect(memberForRole(season, "manager")?.id).toBe("u-alex");
    const withDesigner: Season = { ...season, members: [...season.members.filter((member) => member.id !== "u-noa"), { id: "u-g", name: "Gil", email: "g@example.com", role: "member", job: "Graphic designer", joinedWeek: 1 }] };
    expect(memberForRole(withDesigner, "design")?.id).not.toBe("u-g");
    expect(memberForRole(withDesigner, "graphics")?.id).toBe("u-g");
  });
});

describe("buildSetup", () => {
  it("draws a whole season for a team starting out, with nothing left pointing at old work", () => {
    const { season, report } = buildSetup(exampleSeason(), { stage: "starting", eventName: "Regional final", daysOut: 98, deadlineDaysOut: 83, className: "Development", hoursPerWeek: 6, stretch: false, done: ["register"] });
    expect(season.team.week).toBe(1);
    expect(season.team.totalWeeks).toBeGreaterThanOrEqual(14);
    expect(season.playbook.marks.register).toBe("done");
    expect(season.tasks.some((task) => task.playId === "register")).toBe(false);
    expect(report.count).toBe(season.tasks.length);
    const tasks = new Set(season.tasks.map((task) => task.id));
    const milestones = new Set(season.milestones.map((milestone) => milestone.id));
    for (const task of season.tasks) {
      expect(milestones.has(task.milestoneId)).toBe(true);
      for (const blocker of task.blockedBy) expect(tasks.has(blocker)).toBe(true);
    }
    for (const channel of season.channels) if (channel.linked?.type === "task") expect(tasks.has(channel.linked.id)).toBe(true);
    for (const message of season.messages) if (message.card?.type === "task") expect(tasks.has(message.card.id)).toBe(true);
    for (const entry of season.evidence) if (entry.linked?.type === "task") expect(tasks.has(entry.linked.id)).toBe(true);
    expect(season.milestones.some((milestone) => milestone.playId === "cad-freeze" && milestone.point)).toBe(true);
    expect(missingPlays(season)).toEqual([]);
  });

  it("fills the gaps for a team part of the way through and keeps its plan", () => {
    const before = exampleSeason();
    const { season } = buildSetup(before, { stage: "underway", eventName: before.team.event.name, daysOut: before.team.event.daysOut, deadlineDaysOut: before.team.event.deadlineDaysOut, className: "Development", hoursPerWeek: 6, stretch: true, done: ["renders", ...Object.keys(before.playbook.marks)] });
    for (const task of before.tasks) expect(season.tasks.find((entry) => entry.id === task.id)).toEqual(task);
    expect(status(season, "renders")).toBe("done");
    expect(status(season, "outreach")).toBe("planned");
    expect(missingPlays(season)).toEqual([]);
  });
});

describe("where each step is done", () => {
  it("points only at steps that exist, and at screens of the workspace", async () => {
    const { PLAYS, PLAY_WHERE } = await import("@/lib/season/playbook");
    const ids = new Set(PLAYS.map((play) => play.id));
    for (const [id, href] of Object.entries(PLAY_WHERE)) {
      expect(ids.has(id)).toBe(true);
      expect(href).toMatch(/^\/app\/(today|plan|car|race|money|marketing|pitch|portfolio|chat|team|settings)(\?tab=[a-z]+)?$/);
    }
  });
});
