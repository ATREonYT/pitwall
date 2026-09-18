import { describe, expect, it } from "vitest";
import { blockingFor, checklistCoverage, criticalPath, nextTasksFor, workload } from "@/lib/season/derive";
import { exampleSeason } from "@/lib/season/example";
import { warnings } from "@/lib/season/warnings";

describe("season selectors", () => {
  const season = exampleSeason();

  it("orders my open tasks by due date then priority", () => {
    const keys = nextTasksFor(season, "u-alex").map((task) => task.key);
    expect(keys.slice(0, 3)).toEqual(["FR-12", "FR-14", "FR-10"]);
  });

  it("finds who I am blocking through blockedBy", () => {
    const blocking = blockingFor(season, "u-alex");
    expect(blocking.map((entry) => `${entry.task.key} waits on ${entry.waitsOn.key}`)).toEqual(["FR-9 waits on FR-12"]);
  });

  it("computes the critical path as the longest dependency chain", () => {
    const path = criticalPath(season);
    expect(path.has("m-submission")).toBe(true);
    expect(path.has("m-machining")).toBe(true);
    expect(path.has("m-sponsor")).toBe(false);
  });

  it("sums open hours per member for the next 14 days", () => {
    const { rows, unassignedHours } = workload(season);
    const noa = rows.find((row) => row.member.name === "Noa");
    expect(noa?.hours).toBe(4.5);
    expect(unassignedHours).toBe(0.5);
  });

  it("covers checklist criteria by evidence tag", () => {
    const pm = checklistCoverage(season).find((portfolio) => portfolio.key === "pm");
    expect(pm?.covered.find((criterion) => criterion.tag === "charter")?.has).toBe(true);
    expect(pm?.covered.find((criterion) => criterion.tag === "resources")?.has).toBe(false);
  });
});

describe("warnings (SPEC §7.2)", () => {
  const season = exampleSeason();
  const list = warnings(season);
  const kinds = list.map((warning) => warning.kind);

  it("flags the CNC booking after the machining buffer", () => {
    expect(kinds).toContain("cnc_after_buffer");
    expect(list.find((warning) => warning.kind === "cnc_after_buffer")?.values).toEqual({ week: 12, limit: 9 });
  });

  it("flags stale, unowned and no-check-in cases from the data", () => {
    expect(list.find((warning) => warning.kind === "stale_task")?.values.key).toBe("FR-13");
    expect(kinds).toContain("unowned_milestone_task");
    expect(list.find((warning) => warning.kind === "no_checkin")?.values.name).toBe("Dan");
  });

  it("does not invent warnings that the data does not support", () => {
    expect(kinds).not.toContain("overdue_task");
    expect(kinds).not.toContain("overloaded_member");
  });
});
