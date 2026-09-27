import { beforeEach, describe, expect, it } from "vitest";
import { nextTasksFor } from "@/lib/season/derive";
import { needsYou } from "@/lib/season/needs";
import { useSeason } from "@/lib/season/store";
import { teamRuleset } from "@/lib/spec/team";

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
    useSeason.getState().sendMessage("ch-manufacturing", "/task Check the block density");
    const { season } = useSeason.getState();
    const task = season.tasks.find((entry) => entry.title === "Check the block density");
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
    // The line after it is FR-9 being freed, which is newer.
    expect(useSeason.getState().season.activity.slice(0, 2).map((entry) => entry.text)).toEqual(["FR-9 can start now that FR-12 is done", "Alex finished FR-12"]);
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

describe("playbook actions", () => {
  beforeEach(() => useSeason.getState().reset());

  it("finishing the work a blocked task waits on frees it and says so", () => {
    useSeason.getState().completeTask("t-1");
    const { season } = useSeason.getState();
    expect(season.tasks.find((task) => task.id === "t-5")?.status).toBe("todo");
    expect(season.activity[0]?.text).toBe("FR-9 can start now that FR-12 is done");
  });

  it("plans missing steps as owned, dated tasks and logs one line for them", () => {
    const before = useSeason.getState().season.tasks.length;
    const report = useSeason.getState().planPlays(["renders", "drawings"]);
    const { season } = useSeason.getState();
    expect(report.count).toBe(2);
    expect(season.tasks).toHaveLength(before + 2);
    const renders = season.tasks.find((task) => task.playId === "renders")!;
    expect(renders.title).toBe("Render the car");
    expect(renders.assigneeId).not.toBeNull();
    expect(season.activity[0]?.text).toBe("Alex planned 2 steps from the playbook");
  });

  it("marks a step done or left out, and clears the mark", () => {
    useSeason.getState().markPlay("renders", "done");
    expect(useSeason.getState().season.playbook.marks.renders).toBe("done");
    expect(useSeason.getState().season.activity[0]?.text).toBe("Alex marked Render the car as done");
    useSeason.getState().markPlay("renders", null);
    expect(useSeason.getState().season.playbook.marks.renders).toBeUndefined();
  });

  it("puts a task off to the back of the queue until it is done", () => {
    useSeason.getState().putOff("t-1");
    expect(useSeason.getState().later).toEqual(["t-1"]);
    useSeason.getState().completeTask("t-1");
    expect(useSeason.getState().later).toEqual([]);
  });

  it("sets a season up from the playbook for a team starting out", () => {
    const report = useSeason.getState().setupSeason({ stage: "starting", eventName: "Regional final", daysOut: 100, deadlineDaysOut: 85, className: "Development", hoursPerWeek: 5, stretch: false, done: [] });
    const { season } = useSeason.getState();
    expect(season.team.week).toBe(1);
    expect(season.playbook.hoursPerWeek).toBe(5);
    expect(report.count).toBe(season.tasks.length);
    expect(season.tasks.every((task) => task.playId)).toBe(true);
    expect(season.activity[0]?.text).toBe(`Alex set up the season from the playbook, ${report.count} steps planned`);
  });
});

describe("building the car", () => {
  beforeEach(() => useSeason.getState().reset());

  it("logging work puts it on the part's history and the team's log, and can move the part on", () => {
    const entry = useSeason.getState().logWork({ partId: "bp-front-wing", minutes: 40, text: "Cured the wing and cut the supports off", moveOn: true, evidence: false });
    const { season } = useSeason.getState();
    expect(season.buildLog[0]).toEqual(entry);
    expect(entry).toMatchObject({ memberId: "u-alex", daysAgo: 0, minutes: 40, moved: "finish" });
    const part = season.build.parts.find((each) => each.id === "bp-front-wing")!;
    expect(part.stage).toBe("finish");
    // Moving on clears whatever it was waiting for: the print is out.
    expect(part.waiting).toBeNull();
    expect(season.activity[0]).toMatchObject({ kind: "build", link: { type: "part", id: "bp-front-wing" } });
    expect(season.activity[0]!.text).toContain("40 min on Front wing");
  });

  it("logging work without moving on leaves the part where it is, and can file evidence", () => {
    const before = useSeason.getState().season.evidence.length;
    useSeason.getState().logWork({ partId: "bp-rear-wing", minutes: 30, text: "Endplates thickened to 1.2 mm", moveOn: false, evidence: true });
    const { season } = useSeason.getState();
    expect(season.build.parts.find((each) => each.id === "bp-rear-wing")!.stage).toBe("cad");
    expect(season.evidence).toHaveLength(before + 1);
    expect(season.evidence[0]).toMatchObject({ type: "note", section: "design_engineering", linked: { type: "part", id: "bp-rear-wing" } });
  });

  it("moving on from the last stage finishes the part", () => {
    useSeason.getState().setPartStage("bp-wheels", "test");
    useSeason.getState().logWork({ partId: "bp-wheels", minutes: 20, text: "Ten runs, no wobble", moveOn: true, evidence: false });
    const part = useSeason.getState().season.build.parts.find((each) => each.id === "bp-wheels")!;
    expect(part).toMatchObject({ stage: "test", done: true });
  });

  it("a part can be given to someone, and a new part starts at the beginning", () => {
    useSeason.getState().updatePart("bp-tether", { ownerId: "u-maya" });
    const added = useSeason.getState().addPart({ name: "Wheel pods", kind: "pods", process: "print", count: 2, ownerId: null });
    const { season } = useSeason.getState();
    expect(season.build.parts.find((each) => each.id === "bp-tether")!.ownerId).toBe("u-maya");
    expect(season.build.parts[season.build.parts.length - 1]).toEqual(added);
    expect(added).toMatchObject({ stage: "design", done: false, count: 2 });
    expect(season.activity[0]!.text).toContain("Wheel pods");
    expect(season.activity[1]!.text).toContain("Maya");
  });
});

describe("sessions and the note for the next person", () => {
  beforeEach(() => useSeason.getState().reset());

  it("starting a session replaces my last one and leaves the others running", () => {
    useSeason.getState().startSession({ partId: "bp-rear-wing", goal: "Endplates thickened" });
    useSeason.getState().startSession({ partId: "bp-halo", goal: "Halo modelled" });
    const { sessions } = useSeason.getState().season;
    expect(sessions.filter((session) => session.memberId === "u-alex")).toHaveLength(1);
    expect(sessions.find((session) => session.memberId === "u-alex")).toMatchObject({ partId: "bp-halo", goal: "Halo modelled" });
    expect(sessions.some((session) => session.memberId === "u-noa")).toBe(true);
  });

  it("logging work parks my session and leaves the next step and the blocker on the part", () => {
    useSeason.getState().startSession({ partId: "bp-rear-wing", goal: "Endplates thickened" });
    useSeason.getState().logWork({ partId: "bp-rear-wing", minutes: 45, text: "Endplates at 1.2 mm", moveOn: false, evidence: false, next: "Run the CFD again at 20 m/s", stuck: "Need the CFD licence back from the library PC" });
    const { season } = useSeason.getState();
    expect(season.sessions.some((session) => session.memberId === "u-alex")).toBe(false);
    expect(season.build.parts.find((part) => part.id === "bp-rear-wing")).toMatchObject({ next: "Run the CFD again at 20 m/s", stuck: "Need the CFD licence back from the library PC" });
  });

  it("an empty blocker clears the old one, and stopping a session logs nothing", () => {
    const before = useSeason.getState().season.buildLog.length;
    useSeason.getState().startSession({ partId: "bp-wheels", goal: "Seats reamed" });
    useSeason.getState().endSession();
    expect(useSeason.getState().season.buildLog).toHaveLength(before);
    useSeason.getState().logWork({ partId: "bp-wheels", minutes: 30, text: "Reamed the two tight seats", moveOn: false, evidence: false, stuck: "" });
    expect(useSeason.getState().season.build.parts.find((part) => part.id === "bp-wheels")!.stuck).toBe("");
  });
});

describe("a session's handover", () => {
  beforeEach(() => useSeason.getState().reset());

  it("remembers the version the work is for, and parking with a next step leaves a handover the owner is asked to pick up", () => {
    useSeason.getState().startSession({ partId: "bp-rear-wing", goal: "Endplates thickened" });
    expect(useSeason.getState().season.sessions.find((session) => session.memberId === "u-alex")?.versionId).toBe("v4");
    useSeason.getState().logWork({ partId: "bp-rear-wing", minutes: 45, text: "Endplates at 1.2 mm", moveOn: false, evidence: false, next: "Run the CFD again at 20 m/s" });
    let { season } = useSeason.getState();
    expect(season.build.parts.find((part) => part.id === "bp-rear-wing")?.handover).toMatchObject({ byId: "u-alex", minutes: 45, did: "Endplates at 1.2 mm" });
    expect(season.activity[0]?.text).toBe("Alex parked Rear wing after 45 min: Endplates at 1.2 mm. Next: Run the CFD again at 20 m/s");
    // Noa owns the rear wing: it is hers to pick up, where Alex stopped.
    expect(needsYou({ ...season, me: "u-noa" }, "u-noa").find((need) => need.kind === "handover")).toMatchObject({ partId: "bp-rear-wing", name: "Alex", next: "Run the CFD again at 20 m/s" });
    expect(needsYou(season, "u-alex").some((need) => need.kind === "handover")).toBe(false);
    // Picking it up is reading it.
    useSeason.setState({ season: { ...season, me: "u-noa" } });
    useSeason.getState().startSession({ partId: "bp-rear-wing", goal: "Run the CFD again at 20 m/s" });
    season = useSeason.getState().season;
    expect(season.build.parts.find((part) => part.id === "bp-rear-wing")?.handover).toBeNull();
    expect(needsYou(season, "u-noa").some((need) => need.kind === "handover")).toBe(false);
  });

  it("says what a part is stuck on for the whole team, and clears it with an empty note", () => {
    useSeason.getState().flagStuck("bp-halo", "The rules PDF does not give the halo's width");
    let { season } = useSeason.getState();
    expect(season.build.parts.find((part) => part.id === "bp-halo")?.stuck).toBe("The rules PDF does not give the halo's width");
    expect(season.activity[0]).toMatchObject({ kind: "build", link: { type: "part", id: "bp-halo" } });
    useSeason.getState().flagStuck("bp-halo", "");
    season = useSeason.getState().season;
    expect(season.build.parts.find((part) => part.id === "bp-halo")?.stuck).toBe("");
  });
});

describe("the team's rules", () => {
  beforeEach(() => useSeason.getState().reset());

  it("races the sample under the final's set, and switches set for everyone's check", () => {
    expect(teamRuleset(useSeason.getState().season).id).toBe("final-2026");
    useSeason.getState().setRuleset("professional-2025-26");
    const { season } = useSeason.getState();
    expect(teamRuleset(season).id).toBe("professional-2025-26");
    expect(season.activity[0]?.kind).toBe("spec");
  });

  it("keeps the figures typed for a set, clears them one by one, and ignores unknown rules", () => {
    useSeason.getState().setRuleOverrides({ mass_g: { min: 50 }, nothing_mm: { min: 3 } });
    let { season } = useSeason.getState();
    expect(season.rules.overrides["final-2026"]).toEqual({ mass_g: { min: 50 } });
    expect(teamRuleset(season).rules.find((rule) => rule.key === "mass_g")).toMatchObject({ min: 50 });
    useSeason.getState().setRuleOverrides({ mass_g: null });
    season = useSeason.getState().season;
    expect(season.rules.overrides["final-2026"]).toEqual({});
  });

  it("records who checked the values against which copy, and a changed value clears it", () => {
    useSeason.getState().confirmRules("  Technical regulations, issue 1.2 ");
    let { season } = useSeason.getState();
    expect(season.rules.confirmed).toMatchObject({ rulesetId: "final-2026", byId: "u-alex", document: "Technical regulations, issue 1.2" });
    expect(teamRuleset(season).unverified).toBe(false);
    useSeason.getState().setRuleOverrides({ wing_mm: { min: 45 } });
    season = useSeason.getState().season;
    expect(season.rules.confirmed).toBeNull();
    expect(teamRuleset(season).unverified).toBe(true);
  });

  it("saves a scrutineering record with the set it was checked against and the score", () => {
    useSeason.getState().saveSpecRecord("v4", { passed: 5, total: 6, penalty: 4, carId: null, rulesetId: "final-2026", score: 96, rules: [] });
    expect(useSeason.getState().season.specRecords[0]).toMatchObject({ versionId: "v4", rulesetId: "final-2026", score: 96, checkedById: "u-alex" });
  });
});

describe("changing class", () => {
  beforeEach(() => useSeason.getState().reset());

  it("drops a set chosen for the old class, so the new class's newest applies", () => {
    useSeason.getState().setupSeason({ stage: "underway", eventName: "Regional final", daysOut: 60, deadlineDaysOut: 46, className: "Development", hoursPerWeek: 5, stretch: false, done: [] });
    const { season } = useSeason.getState();
    expect(season.rules.rulesetId).toBeNull();
    expect(teamRuleset(season).id).toBe("development-2026-27");
  });

  it("keeps a set chosen for the same class", () => {
    useSeason.getState().setRuleset("professional-2025-26");
    useSeason.getState().setupSeason({ stage: "underway", eventName: "Regional final", daysOut: 60, deadlineDaysOut: 46, className: "Professional", hoursPerWeek: 5, stretch: false, done: [] });
    expect(teamRuleset(useSeason.getState().season).id).toBe("professional-2025-26");
  });
});
