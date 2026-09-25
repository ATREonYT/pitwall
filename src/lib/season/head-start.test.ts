import { beforeEach, describe, expect, it } from "vitest";
import { blankSeason } from "@/lib/season/blank";
import { exampleSeason } from "@/lib/season/example";
import { calendarEntries } from "@/lib/season/calendar";
import { isUnplanned } from "@/lib/season/derive";
import { HEAD_START_DAYS, headStart, START_MILESTONE, weekOfDay, type SetupInput } from "@/lib/season/plan";
import { HEAD_START } from "@/lib/season/playbook";
import { useSeason } from "@/lib/season/store";
import type { Member } from "@/lib/season/types";

const people: Member[] = [
  { id: "u-ana", name: "Ana", email: "ana@example.com", role: "manager", job: "Team manager", joinedWeek: 1 },
  { id: "u-ben", name: "Ben", email: "ben@example.com", role: "member", job: "Design engineer", joinedWeek: 1 },
  { id: "u-cai", name: "Cai", email: "cai@example.com", role: "member", job: "Manufacturing", joinedWeek: 1 },
];
const setup = (stage: SetupInput["stage"]): SetupInput => ({ stage, eventName: "Regional final", daysOut: 100, deadlineDaysOut: 80, className: "Development", hoursPerWeek: 5, stretch: false, done: [] });
const newTeam = () => blankSeason({ team: { id: "t", name: "North Star Racing", className: "entry", inviteCode: "ABCDEF", fundraisingTarget: null }, members: people, me: "u-ana", today: "2026-09-25" });

describe("a head start for a new team", () => {
  beforeEach(() => useSeason.getState().reset());

  it("lists the long-lead steps a new team has not put in yet", () => {
    const items = headStart(newTeam());
    expect(items.map((item) => item.play.id)).toEqual(HEAD_START.map((step) => step.id));
    expect(items.every((item) => item.status === "missing")).toBe(true);
  });

  it("plans them all at once in the first weeks, in order, each with an owner", () => {
    useSeason.setState({ season: newTeam() });
    const missing = headStart(useSeason.getState().season).map((item) => item.play.id);
    const report = useSeason.getState().planPlays(missing, HEAD_START_DAYS);
    expect(report.count).toBe(HEAD_START.length);
    const season = useSeason.getState().season;
    const due = (id: string) => season.tasks.find((task) => task.playId === id)!.dueInDays;
    // Early: nothing waits for its usual date weeks before the event.
    for (const { id, day } of HEAD_START) expect(due(id)).toBeLessThanOrEqual(day + 10);
    expect(due("read-rules")).toBe(3);
    // Machine time follows the rules it depends on.
    expect(due("book-machine")).toBeGreaterThanOrEqual(due("read-rules"));
    expect(season.tasks.filter((task) => task.playId).every((task) => task.assigneeId !== null)).toBe(true);
    expect(headStart(season).every((item) => item.status === "planned")).toBe(true);
  });

  it("leaves a team that has already done them alone", () => {
    const items = headStart(exampleSeason());
    expect(items.filter((item) => item.status === "missing").length).toBeLessThan(HEAD_START.length);
  });

  it("does not count as setting the season up: the event stays unset, with no made-up dates on the calendar", () => {
    useSeason.setState({ season: newTeam() });
    useSeason.getState().planPlays(HEAD_START.map((step) => step.id), HEAD_START_DAYS);
    const season = useSeason.getState().season;
    expect(season.tasks.length).toBe(HEAD_START.length);
    expect(isUnplanned(season)).toBe(true);
    const kinds = calendarEntries(season, season.blackouts).map((entry) => entry.kind);
    expect(kinds).toContain("task");
    expect(kinds).not.toContain("event");
    expect(kinds).not.toContain("deadline");
  });

  it("is kept by the team's first setup, even as a team starting out, and only the rest is added", () => {
    useSeason.setState({ season: newTeam() });
    useSeason.getState().planPlays(HEAD_START.map((step) => step.id), HEAD_START_DAYS);
    const early = useSeason.getState().season.tasks;
    const first = early.find((task) => task.playId === "read-rules")!;
    useSeason.getState().setTaskStatus(first.id, "done");
    useSeason.getState().setupSeason(setup("starting"));
    const season = useSeason.getState().season;
    expect(season.team.event.set).toBe(true);
    expect(isUnplanned(season)).toBe(false);
    // The same eight tasks, the finished one still finished, and none of them planned twice.
    for (const task of early) expect(season.tasks.some((entry) => entry.id === task.id)).toBe(true);
    expect(season.tasks.find((task) => task.id === first.id)?.status).toBe("done");
    for (const { id } of HEAD_START) expect(season.tasks.filter((task) => task.playId === id).length).toBe(1);
    expect(season.tasks.length).toBeGreaterThan(HEAD_START.length);
    expect(calendarEntries(season, season.blackouts).some((entry) => entry.kind === "event")).toBe(true);
  });

  it("sits under one Getting started milestone, and the setup draws each phase where its steps fall", () => {
    useSeason.setState({ season: newTeam() });
    useSeason.getState().planPlays(HEAD_START.map((step) => step.id), HEAD_START_DAYS);
    const early = useSeason.getState().season;
    expect(early.milestones.map((milestone) => milestone.id)).toEqual([START_MILESTONE]);
    useSeason.getState().setupSeason(setup("starting"));
    const season = useSeason.getState().season;
    // Every step inside its milestone's weeks: no two-week Manufacture holding work due months later.
    // Thanks after the event stay on the season's last week, by design.
    for (const task of season.tasks.filter((entry) => entry.dueInDays <= season.team.event.daysOut)) {
      const milestone = season.milestones.find((entry) => entry.id === task.milestoneId)!;
      const week = weekOfDay(season, task.dueInDays);
      expect(week, task.title).toBeGreaterThanOrEqual(milestone.start);
      expect(week, task.title).toBeLessThanOrEqual(milestone.end + milestone.bufferWeeks);
    }
    expect(season.milestones.filter((milestone) => milestone.phase === "make" && !milestone.point).length).toBe(1);
  });

  it("is replaced, as the sheet warns, when a season that was set up before starts again", () => {
    useSeason.setState({ season: newTeam() });
    useSeason.getState().setupSeason(setup("starting"));
    const rules = useSeason.getState().season.tasks.find((task) => task.playId === "read-rules")!;
    useSeason.getState().setTaskStatus(rules.id, "done");
    useSeason.getState().addTask({ title: "Find a workshop", milestoneId: "", assigneeId: null, estimateMin: 30, dueInDays: 4 });
    useSeason.getState().setupSeason(setup("starting"));
    const after = useSeason.getState().season.tasks;
    // A fresh plan: the extra task is gone and the rules are a step to do again, once.
    expect(after.some((task) => task.title === "Find a workshop")).toBe(false);
    expect(after.filter((task) => task.playId === "read-rules").map((task) => task.status)).toEqual(["todo"]);
  });

  it("gives a task added before any milestone a milestone of its own, instead of failing", () => {
    useSeason.setState({ season: newTeam() });
    const task = useSeason.getState().addTask({ title: "Find a workshop", milestoneId: "", assigneeId: null, estimateMin: 30, dueInDays: 4 });
    const season = useSeason.getState().season;
    expect(season.milestones.map((milestone) => milestone.title)).toEqual(["Getting started"]);
    expect(task.milestoneId).toBe(season.milestones[0]!.id);
  });
});
