import { beforeEach, describe, expect, it } from "vitest";
import { messages } from "@/lib/messages";
import { BLANK_IDENTITY, BLANK_PITCH, clock, normalizeIdentity, normalizePitch, parseClock, parseHex, rehearsalReport, standSummary, talkPlan, toPractise } from "@/lib/pitch/model";
import { applyRows, diffSeasons } from "@/lib/season/persist";
import { blankSeason } from "@/lib/season/blank";
import { exampleSeason } from "@/lib/season/example";
import { useSeason } from "@/lib/season/store";
import type { JudgeQuestion, TalkPart } from "@/lib/season/types";

const part = (id: string, seconds: number, extra: Partial<TalkPart> = {}): TalkPart => ({ id, title: id, area: "design", speakerId: "u-noa", seconds, notes: "", ...extra });

describe("times", () => {
  it("reads and writes a clock", () => {
    expect(clock(570)).toBe("9:30");
    expect(clock(5)).toBe("0:05");
    expect(clock(-21)).toBe("−0:21");
    expect(parseClock("1:30")).toBe(90);
    expect(parseClock("10.00")).toBe(600);
    expect(parseClock("45")).toBe(45);
    expect(parseClock("1:75")).toBeNull();
    expect(parseClock("soon")).toBeNull();
  });
});

describe("the talk", () => {
  const season = exampleSeason();

  it("adds the outline up against the limit and names who speaks", () => {
    const plan = talkPlan(season.talk, season.pitch.talkLimitS, season.members);
    expect(plan.plannedS).toBe(540);
    expect(plan.spareS).toBe(60);
    expect(plan.missing).toEqual([]);
    expect(plan.silent).toEqual([]);
    expect(plan.speakers[0]).toEqual({ memberId: "u-alex", seconds: 165 });
  });

  it("says which judged areas the outline leaves out, which parts have no speaker, and who never speaks", () => {
    const plan = talkPlan([part("a", 60, { area: "design" }), part("b", 60, { area: "enterprise", speakerId: null })], 600, season.members);
    expect(plan.missing).toEqual(["team", "testing", "making", "management", "sustainability", "close"]);
    expect(plan.unspoken.map((entry) => entry.id)).toEqual(["b"]);
    expect(plan.silent.map((member) => member.name)).toEqual(["Alex", "Maya", "Dan"]);
    // An empty outline has nothing to warn about yet: it has a button to start one instead.
    expect(talkPlan([], 600, season.members)).toMatchObject({ missing: [], silent: [] });
  });

  it("reports a run-through against the plan and the limit, and the parts that ran long", () => {
    const report = rehearsalReport(season.rehearsals[1]!, season.talk, season.pitch.talkLimitS);
    expect(report.spareS).toBe(-21);
    expect(report.long.map((entry) => [entry.part.id, entry.overS])).toEqual([["tp-8", 40]]);
    expect(rehearsalReport(season.rehearsals[0]!, season.talk, 600).spareS).toBe(26);
  });
});

describe("the questions", () => {
  const now = Date.UTC(2026, 8, 25);
  const question = (id: string, confidence: JudgeQuestion["confidence"], daysAgo: number | null): JudgeQuestion => ({ id, interview: "engineering", question: id, ownerId: "u-noa", points: "", practisedAt: daysAgo === null ? null : now - daysAgo * 86_400_000, confidence });

  it("puts the shakiest first, then the longest without practice, and rests what is solid and fresh", () => {
    const list = [question("solid-fresh", 3, 2), question("solid-old", 3, 20), question("shaky-new", 1, 1), question("never", 0, null), question("zero-old", 0, 9)];
    expect(toPractise(list, now, 5).map((entry) => entry.id)).toEqual(["never", "zero-old", "shaky-new", "solid-old"]);
  });
});

describe("the stand and the look", () => {
  it("adds up the stand against its budget line", () => {
    const season = exampleSeason();
    expect(standSummary(season.standItems, season.budget)).toMatchObject({ ready: 1, total: 5, plannedCost: 170 });
    expect(standSummary(season.standItems, season.budget).budget?.planned).toBe(350);
    expect(standSummary([], []).budget).toBeNull();
  });

  it("reads a colour the way a designer types it", () => {
    expect(parseHex("#1f4fd8")).toBe("#1F4FD8");
    expect(parseHex("fff")).toBe("#FFFFFF");
    expect(parseHex("blue")).toBeNull();
  });

  it("survives whatever an older workspace stored", () => {
    expect(normalizePitch(undefined)).toEqual(BLANK_PITCH);
    expect(normalizePitch({ talkLimitS: 5, frameMm: { width: -2, depth: 900 }, riskAssessment: "yes" })).toEqual({ ...BLANK_PITCH, frameMm: { width: null, depth: 900, height: null } });
    expect(normalizeIdentity(null)).toEqual(BLANK_IDENTITY);
    expect(normalizeIdentity({ colours: [{ id: "c", hex: "#000000", name: "Black", use: "" }, { hex: 3 }], follows: { car: true, stand: "no" } })).toMatchObject({ colours: [{ id: "c" }], follows: { car: true } });
  });

  it("saves the talk, the questions, the stand and the look with the workspace", () => {
    const blank = blankSeason({ team: { id: "t", name: "North Star Racing", className: "entry", inviteCode: "ABCDEF", fundraisingTarget: null }, members: [], me: "u", today: "2026-09-25" });
    const sample = exampleSeason();
    const full = { ...blank, talk: sample.talk, rehearsals: sample.rehearsals, questions: sample.questions, standItems: sample.standItems, packing: sample.packing, pitch: sample.pitch, identity: sample.identity };
    const changes = diffSeasons(blank, full);
    const kinds = new Set(changes.map((change) => change.kind));
    expect([...kinds].sort()).toEqual(["identity", "packing", "pitch", "questions", "rehearsals", "standItems", "talk"]);
    const back = applyRows(blank, changes.map((change, index) => ({ ...change, seq: index + 1, createdSeq: index + 1 })));
    expect(back.talk.map((entry) => entry.id)).toEqual(sample.talk.map((entry) => entry.id));
    expect(back.rehearsals.map((entry) => entry.id)).toEqual(sample.rehearsals.map((entry) => entry.id));
    expect(back.pitch).toEqual(sample.pitch);
    expect(back.identity).toEqual(sample.identity);
  });
});

describe("the pitch in the store", () => {
  beforeEach(() => useSeason.getState().reset());

  it("starts an outline from the usual one, moves and removes parts", () => {
    useSeason.setState((state) => ({ season: { ...state.season, talk: [] } }));
    expect(useSeason.getState().addTalkTemplate()).toBe(messages.pitch.templates.outline.length);
    const [first, second] = useSeason.getState().season.talk;
    useSeason.getState().moveTalkPart(second!.id, -1);
    expect(useSeason.getState().season.talk[0]!.id).toBe(second!.id);
    useSeason.getState().moveTalkPart(second!.id, -1);
    expect(useSeason.getState().season.talk[0]!.id).toBe(second!.id);
    useSeason.getState().removeTalkPart(first!.id);
    expect(useSeason.getState().season.talk.some((entry) => entry.id === first!.id)).toBe(false);
  });

  it("keeps a run-through first in the list and in the team's trail", () => {
    useSeason.getState().saveRehearsal({ parts: { "tp-1": 60 }, totalS: 598, audience: "Two parents", feedback: "" });
    const { season } = useSeason.getState();
    expect(season.rehearsals[0]).toMatchObject({ totalS: 598, audience: "Two parents", byId: "u-alex" });
    expect(season.activity[0]?.text).toContain("9:58");
  });

  it("adds only the usual questions and packing a team does not have yet", () => {
    expect(useSeason.getState().addQuestionTemplate()).toBe(0);
    useSeason.setState((state) => ({ season: { ...state.season, questions: [], packing: [] } }));
    expect(useSeason.getState().addQuestionTemplate()).toBe(messages.pitch.templates.questions.length);
    expect(useSeason.getState().addQuestionTemplate()).toBe(0);
    expect(useSeason.getState().addPackingTemplate()).toBe(messages.pitch.templates.packing.length);
    expect(useSeason.getState().addPackingTemplate()).toBe(0);
  });

  it("marks a question practised, and logs a stand item made ready", () => {
    useSeason.getState().practiseQuestion("q-3");
    expect(useSeason.getState().season.questions.find((entry) => entry.id === "q-3")!.practisedAt).toBeGreaterThan(0);
    useSeason.getState().updateStandItem("si-4", { status: "ready" });
    expect(useSeason.getState().season.activity[0]?.kind).toBe("build");
  });
});
