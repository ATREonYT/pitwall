import { beforeEach, describe, expect, it } from "vitest";
import { connectionsOf } from "@/lib/season/connections";
import { useSeason } from "@/lib/season/store";

/** Front wing → v4 → its best run → the time it gained → the tasks, comments and evidence about it. */
describe("what a piece of work is connected to", () => {
  beforeEach(() => useSeason.getState().reset());
  const state = () => useSeason.getState();
  const labels = (items: { label: string }[]) => items.map((item) => item.label);

  it("follows a version to the part it changed, its best run and the time it gained on the one before", () => {
    const { chain, around } = connectionsOf(state().season, { type: "version", id: "v4" });
    expect(labels(chain)).toEqual(["Front wing", "Run 16", "−0.014 s"]);
    expect(chain[2]).toMatchObject({ kind: "gain", detail: "against v3", faster: true, link: { type: "version", id: "v3" } });
    // The tasks that name it, open ones first, then the talk and the record.
    expect(labels(around)).toEqual(["FR-12", "FR-15", "FR-13", "FR-10", "2 comments", "Keep v4 for CNC", "CNC: toolpath tp-3 failed"]);
  });

  it("credits a part with time only when the version's change list names it", () => {
    const wing = connectionsOf(state().season, { type: "part", id: "bp-front-wing" });
    expect(labels(wing.chain)).toEqual(["v4", "Run 16", "−0.014 s"]);
    const rear = connectionsOf(state().season, { type: "part", id: "bp-rear-wing" });
    expect(rear.chain).toEqual([expect.objectContaining({ kind: "version", label: "v4", detail: "being built" })]);
    expect(labels(rear.around)).toContain("FR-15");
    const wheels = connectionsOf(state().season, { type: "part", id: "bp-wheels" });
    expect(labels(wheels.around)).toEqual(["1 comment", "Print wheels standing up"]);
  });

  it("shows a slow run against the version before as time lost", () => {
    const { chain, around } = connectionsOf(state().season, { type: "run", id: "tr-17" });
    expect(labels(chain)).toEqual(["Front wing", "v4", "+0.012 s"]);
    expect(chain[2]!.faster).toBe(false);
    expect(labels(around)).toEqual(["1 comment"]);
  });

  it("has no time to compare for the first version", () => {
    const { chain } = connectionsOf(state().season, { type: "version", id: "v1" });
    expect(chain.some((item) => item.kind === "gain")).toBe(false);
    expect(labels(chain)).toEqual(["Run 2"]);
  });

  it("follows a task to what it came from, the parts it names, its milestone and what is in its way", () => {
    const machine = connectionsOf(state().season, { type: "task", id: "t-5" });
    expect(labels(machine.chain)).toEqual(["Body"]);
    expect(machine.around).toEqual(expect.arrayContaining([expect.objectContaining({ kind: "task", label: "FR-12", detail: "in the way" }), expect.objectContaining({ kind: "milestone" })]));
    const book = connectionsOf(state().season, { type: "task", id: "t-1" });
    expect(labels(book.chain)).toEqual(["Body", "v4"]);
    expect(book.around).toEqual(expect.arrayContaining([expect.objectContaining({ label: "FR-9", detail: "waits on this" }), expect.objectContaining({ label: "1 comment" })]));
    const task = state().commentToTask("cm-4", { title: "Ream the wheel seats", assigneeId: "u-maya", dueInDays: 1 })!;
    expect(connectionsOf(state().season, { type: "task", id: task.id }).chain[0]).toMatchObject({ kind: "part", label: "Wheels", detail: "from a comment" });
  });
});
