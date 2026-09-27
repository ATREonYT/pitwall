import { describe, expect, it } from "vitest";
import { exampleSeason } from "@/lib/season/example";
import { needsYou } from "@/lib/season/needs";
import type { Season } from "@/lib/season/types";

const as = (season: Season, me: string, role?: "manager" | "member" | "teacher"): Season => ({
  ...season,
  me,
  members: role ? season.members.map((member) => (member.id === me ? { ...member, role } : member)) : season.members,
});

describe("what needs you on Today", () => {
  it("puts a teammate waiting first, then a question put to you, someone stuck, the check-in and a manager's loose ends", () => {
    const list = needsYou(exampleSeason(), "u-alex");
    const kinds = list.map((need) => need.kind);
    expect(kinds.slice(0, 5)).toEqual(["waiting", "mention", "stuck", "checkin", "unowned"]);
    expect(list[0]).toMatchObject({ kind: "waiting", key: "FR-12", name: "Noa", title: "Machine the body" });
    expect(list[1]).toMatchObject({ kind: "mention", name: "Noa", on: { type: "version", id: "v4" }, pinned: true });
    expect(list[2]).toMatchObject({ kind: "stuck", name: "Maya", part: "Wheels" });
    expect(list.find((need) => need.kind === "unowned")).toMatchObject({ count: 4 });
    // The team's warnings follow, without repeating the unowned count.
    expect(kinds.filter((kind) => kind === "warning").length).toBeGreaterThan(0);
    expect(list.some((need) => need.kind === "warning" && need.warning.kind === "unowned_milestone_task")).toBe(false);
  });

  it("drops the check-in once it is written, and never lists your own stuck part", () => {
    const season = exampleSeason();
    const done = { ...season, checkins: [...season.checkins, { id: "c-now", memberId: "u-alex", week: season.team.week, done: "", doing: "", stuck: "" }] };
    expect(needsYou(done, "u-alex").some((need) => need.kind === "checkin")).toBe(false);
    expect(needsYou(as(season, "u-maya"), "u-maya").some((need) => need.kind === "stuck")).toBe(false);
  });

  it("shows a member only the warnings about their own work, and no team counts", () => {
    const season = as(exampleSeason(), "u-noa");
    const list = needsYou(season, "u-noa");
    expect(list.some((need) => need.kind === "unowned")).toBe(false);
    const mine = new Set(season.tasks.filter((task) => task.assigneeId === "u-noa").map((task) => task.id));
    for (const need of list) if (need.kind === "warning") expect(mine.has(need.warning.link.taskId ?? "")).toBe(true);
  });

  it("gives a teacher the team's warnings, but nothing to write or to unblock", () => {
    const list = needsYou(as(exampleSeason(), "u-dan", "teacher"), "u-dan");
    expect(list.some((need) => need.kind === "checkin" || need.kind === "waiting" || need.kind === "unowned")).toBe(false);
    expect(list.some((need) => need.kind === "warning")).toBe(true);
  });
});
