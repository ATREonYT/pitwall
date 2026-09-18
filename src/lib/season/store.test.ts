import { beforeEach, describe, expect, it } from "vitest";
import { nextTasksFor } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";

describe("season store", () => {
  beforeEach(() => useSeason.getState().reset());

  it("completing a task removes it from my queue and the next one steps up", () => {
    const before = nextTasksFor(useSeason.getState().season, "u-alex").map((task) => task.key);
    useSeason.getState().completeTask("t-1");
    const after = nextTasksFor(useSeason.getState().season, "u-alex").map((task) => task.key);
    expect(before[0]).toBe("FR-12");
    expect(after).not.toContain("FR-12");
    expect(after[0]).toBe(before[1]);
  });

  it("a /task message creates a task with the next key and posts a card", () => {
    useSeason.getState().sendMessage("ch-manufacturing", "/task Check the balsa density");
    const { season } = useSeason.getState();
    const task = season.tasks.find((entry) => entry.title === "Check the balsa density");
    expect(task?.key).toBe("FR-21");
    const message = season.messages[season.messages.length - 1];
    expect(message?.card).toEqual({ type: "task", id: task?.id });
  });

  it("ticking an obligation flips it and nothing else", () => {
    useSeason.getState().toggleObligation("s-1", 3);
    const sponsor = useSeason.getState().season.sponsors.find((entry) => entry.id === "s-1");
    expect(sponsor?.obligations[3]?.done).toBe(true);
    expect(sponsor?.obligations[4]?.done).toBe(false);
  });

  it("a check-in lands on the current week for me", () => {
    useSeason.getState().submitCheckin({ done: "a", doing: "b", stuck: "" });
    const { season } = useSeason.getState();
    expect(season.checkins[0]).toMatchObject({ memberId: "u-alex", week: 6, done: "a" });
  });
});
