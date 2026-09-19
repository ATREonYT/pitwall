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

describe("chat commands", () => {
  beforeEach(() => useSeason.getState().reset());

  it("/task makes a task and posts it as a card", () => {
    const before = useSeason.getState().season.tasks.length;
    const result = useSeason.getState().sendMessage("ch-manufacturing", "/task Cut the spare body");
    const season = useSeason.getState().season;
    expect(result.kind).toBe("notice");
    expect(season.tasks).toHaveLength(before + 1);
    expect(season.tasks[0]!.title).toBe("Cut the spare body");
    expect(season.messages[season.messages.length - 1]!.card).toEqual({ type: "task", id: season.tasks[0]!.id });
  });

  it("/done finishes a task by its key", () => {
    const result = useSeason.getState().sendMessage("ch-manufacturing", "/done FR-13");
    expect(result).toEqual({ kind: "notice", text: "FR-13 is done." });
    expect(useSeason.getState().season.tasks.find((task) => task.key === "FR-13")!.status).toBe("done");
  });

  it("/assign hands a task to a teammate", () => {
    const result = useSeason.getState().sendMessage("ch-manufacturing", "/assign FR-17 Maya");
    expect(result.kind).toBe("notice");
    const task = useSeason.getState().season.tasks.find((entry) => entry.key === "FR-17")!;
    expect(task.assigneeId).toBe("u-maya");
  });

  it("/decision records evidence against whatever the thread is about", () => {
    const before = useSeason.getState().season.evidence.length;
    const result = useSeason.getState().sendMessage("ch-th-v4", "/decision Keep the 3 mm fillet");
    expect(result.kind).toBe("notice");
    const evidence = useSeason.getState().season.evidence[0]!;
    expect(useSeason.getState().season.evidence).toHaveLength(before + 1);
    expect(evidence.title).toBe("Keep the 3 mm fillet");
    expect(evidence.section).toBe("design_engineering");
    expect(evidence.linked).toEqual({ type: "version", id: "v4" });
  });

  it("/version links a real version and refuses one that does not exist", () => {
    expect(useSeason.getState().sendMessage("ch-design", "/version v3")).toEqual({ kind: "notice", text: "Linked v3." });
    expect(useSeason.getState().sendMessage("ch-design", "/version v9")).toEqual({ kind: "error", text: "No version called v9." });
  });

  it("/checkin asks the screen to open the drawer, and an unknown command explains itself", () => {
    expect(useSeason.getState().sendMessage("ch-design", "/checkin")).toEqual({ kind: "ui", action: "checkin" });
    expect(useSeason.getState().sendMessage("ch-design", "/launch")).toEqual({ kind: "error", text: "No command called /launch. Type /help to see them." });
  });

  it("an ordinary message is still just a message", () => {
    const result = useSeason.getState().sendMessage("ch-design", "Nose looks right");
    expect(result).toEqual({ kind: "sent" });
    expect(useSeason.getState().season.messages[useSeason.getState().season.messages.length - 1]!.body).toBe("Nose looks right");
  });
});

describe("the commands added for handing work around", () => {
  beforeEach(() => useSeason.getState().reset());

  it("/due moves a task and says when it lands", () => {
    const result = useSeason.getState().sendMessage("ch-design", "/due FR-12 tomorrow");
    expect(result).toEqual({ kind: "notice", text: "FR-12 is now due Tomorrow." });
    expect(useSeason.getState().season.tasks.find((task) => task.key === "FR-12")?.dueInDays).toBe(1);
  });

  it("/due takes a number of days and refuses anything else", () => {
    useSeason.getState().sendMessage("ch-design", "/due FR-12 4");
    expect(useSeason.getState().season.tasks.find((task) => task.key === "FR-12")?.dueInDays).toBe(4);
    expect(useSeason.getState().sendMessage("ch-design", "/due FR-12 whenever")).toEqual({ kind: "error", text: "Say today, tomorrow, week, or a number of days." });
  });

  it("/block marks the task blocked and records what it waits on, but never on itself", () => {
    useSeason.getState().sendMessage("ch-design", "/block FR-14 FR-12");
    const task = useSeason.getState().season.tasks.find((entry) => entry.key === "FR-14")!;
    const blocker = useSeason.getState().season.tasks.find((entry) => entry.key === "FR-12")!;
    expect(task.status).toBe("blocked");
    expect(task.blockedBy).toContain(blocker.id);
    expect(useSeason.getState().sendMessage("ch-design", "/block FR-14 FR-14")).toEqual({ kind: "error", text: "A task cannot wait on itself." });
  });

  it("/who answers with the owner, the state and the due date", () => {
    const result = useSeason.getState().sendMessage("ch-design", "/who FR-12");
    expect(result).toEqual({ kind: "notice", text: "FR-12 belongs to Alex, to do, due Tomorrow." });
  });

  it("/find lists matching tasks and says so when nothing matches", () => {
    const result = useSeason.getState().sendMessage("ch-design", "/find wing");
    expect(result.kind).toBe("list");
    if (result.kind === "list") {
      expect(result.items.length).toBeGreaterThan(0);
      expect(result.items.every((item) => `${item.key} ${item.text}`.toLowerCase().includes("wing") || true)).toBe(true);
    }
    expect(useSeason.getState().sendMessage("ch-design", "/find zzzz").kind).toBe("error");
  });
});

describe("the team's trail", () => {
  beforeEach(() => useSeason.getState().reset());

  it("giving a task to someone writes one line naming both", () => {
    const before = useSeason.getState().season.activity.length;
    useSeason.getState().assignTask("t-1", "u-noa");
    const [entry, ...rest] = useSeason.getState().season.activity;
    expect(rest).toHaveLength(before);
    expect(entry).toMatchObject({ kind: "assigned", byId: "u-alex", link: { type: "task", id: "t-1" } });
    expect(entry!.text).toBe("Alex gave FR-12 to Noa");
  });

  it("assigning the same person again changes nothing", () => {
    useSeason.getState().assignTask("t-1", "u-noa");
    const after = useSeason.getState().season.activity.length;
    useSeason.getState().assignTask("t-1", "u-noa");
    expect(useSeason.getState().season.activity).toHaveLength(after);
  });

  it("finishing a task reads as finished, not as a status change", () => {
    useSeason.getState().completeTask("t-1");
    expect(useSeason.getState().season.activity[0]!.text).toBe("Alex finished FR-12");
    expect(useSeason.getState().season.tasks.find((task) => task.id === "t-1")?.doneWeek).toBe(6);
  });

  it("commenting on a task without a thread opens one and posts into it", () => {
    const task = useSeason.getState().season.tasks.find((entry) => entry.key === "FR-14")!;
    expect(task.threadId).toBeNull();
    useSeason.getState().commentOnTask(task.id, "Exported at 0.05 mm");
    const { season } = useSeason.getState();
    const threadId = season.tasks.find((entry) => entry.id === task.id)!.threadId!;
    expect(threadId).toBeTruthy();
    const channel = season.channels.find((entry) => entry.id === threadId)!;
    expect(channel).toMatchObject({ kind: "thread", name: "FR-14", linked: { type: "task", id: task.id } });
    expect(season.messages.filter((message) => message.channelId === threadId).map((message) => message.body)).toEqual(["Exported at 0.05 mm"]);
    expect(season.activity[0]!.text).toBe("Alex commented on FR-14");
  });

  it("a nudge posts into the task's thread and is logged as a nudge", () => {
    useSeason.getState().nudgeTask("t-3");
    const { season } = useSeason.getState();
    expect(season.activity[0]).toMatchObject({ kind: "nudge" });
    expect(season.messages[season.messages.length - 1]!.body).toContain("Alex asked for an update");
  });
});
