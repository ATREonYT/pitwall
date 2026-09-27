import { beforeEach, describe, expect, it } from "vitest";
import { historyOf } from "@/lib/season/history";
import { useSeason } from "@/lib/season/store";

/** Each thing's history: what changed, who changed it and, when they said, why. */
describe("history of a piece of work", () => {
  beforeEach(() => useSeason.getState().reset());
  const state = () => useSeason.getState();
  const task = (id: string) => ({ type: "task", id }) as const;

  it("keeps the reason given when a task is blocked", () => {
    state().setTaskStatus("t-2", "blocked", "  Waiting for the v4 assembly to be frozen ");
    const [latest] = historyOf(state().season, task("t-2"));
    expect(latest).toMatchObject({ kind: "status", text: "Alex moved FR-14 to Blocked", why: "Waiting for the v4 assembly to be frozen", byId: "u-alex" });
    // Without one, the line stands on its own.
    state().setTaskStatus("t-2", "todo");
    expect(historyOf(state().season, task("t-2"))[0]!.why).toBeUndefined();
  });

  it("says what was renamed or rewritten, and nothing when nothing changed", () => {
    state().editTask("t-2", { title: "Upload the wing bracket STL and STEP" });
    state().editTask("t-2", { description: "Both formats, same tolerance." });
    const before = state().season.activity.length;
    state().editTask("t-2", { title: "Upload the wing bracket STL and STEP" });
    expect(state().season.activity.length).toBe(before);
    expect(historyOf(state().season, task("t-2")).map((entry) => entry.text).slice(0, 2)).toEqual(["Alex rewrote the description of FR-14", "Alex renamed FR-14 to Upload the wing bracket STL and STEP"]);
  });

  it("names the fields of a version that changed, with the reason when the decision or the reason did", () => {
    const v4 = state().season.versions.find((entry) => entry.id === "v4")!;
    // The version form saves every field at once; only the ones that differ are named.
    state().updateVersion("v4", { name: v4.name, massG: 49.4, dragN: v4.dragN, decision: "Keep for CNC, thicker endplate", why: "Endplate flexed at 20 m/s; 0.4 mm more costs 0.3 g.", changelog: v4.changelog });
    const [latest] = historyOf(state().season, { type: "version", id: "v4" });
    expect(latest).toMatchObject({ text: "Alex changed the mass, the decision and the reason on v4-front-wing", why: "Endplate flexed at 20 m/s; 0.4 mm more costs 0.3 g." });
    // Saving the form untouched is not a change.
    const before = state().season.activity.length;
    state().updateVersion("v4", { name: "v4-front-wing" });
    expect(state().season.activity.length).toBe(before);
  });

  it("carries a run's note as its reason, and a new version's why", () => {
    state().logRun({ versionId: "v4", timeS: 1.201, reactionS: null, starterId: null, note: "Guide rubbing on lane 2" });
    expect(historyOf(state().season, { type: "version", id: "v4" })[0]).toMatchObject({ kind: "run", why: "Guide rubbing on lane 2" });
    const version = state().addVersion({ name: "v5-endplate", notes: "Thicker front wing endplate" });
    expect(historyOf(state().season, { type: "version", id: version.id })[0]).toMatchObject({ kind: "created", why: "Thicker front wing endplate" });
  });

  it("leaves out talk: chat, comments and nudges", () => {
    state().addComment({ on: task("t-1"), body: "Northgate replied." });
    state().nudgeTask("t-3");
    const kinds = new Set([...historyOf(state().season, task("t-1")), ...historyOf(state().season, task("t-3"))].map((entry) => entry.kind));
    expect(kinds.has("comment")).toBe(false);
    expect(kinds.has("nudge")).toBe(false);
  });

  it("shows a stint on a part once, from the part's own record", () => {
    state().logWork({ partId: "bp-halo", minutes: 30, text: "Modelled the halo at the rules size", moveOn: false, evidence: false });
    const lines = historyOf(state().season, { type: "part", id: "bp-halo" });
    expect(lines.some((entry) => entry.text.includes("Modelled the halo at the rules size"))).toBe(false);
    state().updatePart("bp-halo", { ownerId: "u-noa" });
    expect(historyOf(state().season, { type: "part", id: "bp-halo" })[0]).toMatchObject({ kind: "assigned" });
  });

  it("says someone took a task rather than gave it to themselves", () => {
    state().assignTask("t-6", "u-alex");
    expect(historyOf(state().season, task("t-6"))[0]!.text).toBe("Alex took FR-17");
  });
});
