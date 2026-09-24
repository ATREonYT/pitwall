import { beforeEach, describe, expect, it } from "vitest";
import { catchUp, concerns, teamDay } from "@/lib/season/catchup";
import { exampleSeason } from "@/lib/season/example";
import { markSeen, visitSince, VISIT_GAP_MS } from "@/lib/season/seen";
import type { ActivityEntry } from "@/lib/season/types";

const season = exampleSeason();
const entry = (patch: Partial<ActivityEntry>): ActivityEntry => ({ id: "x", byId: "u-noa", when: "", at: 0, kind: "status", text: "", link: null, ...patch });

describe("since you were last here", () => {
  it("leaves out what I did and what happened before, newest first", () => {
    const since = Math.min(...season.activity.map((item) => item.at ?? 0)) - 1;
    const result = catchUp(season, "u-alex", since);
    expect(result.total).toBe(season.activity.filter((item) => item.byId !== "u-alex").length);
    const all = [...result.forMe, ...result.others];
    expect(all.every((item) => item.byId !== "u-alex")).toBe(true);
    expect(catchUp(season, "u-alex", Date.now() + 1).total).toBe(0);
  });

  it("puts what touches my work first: my task, my part, or my name", () => {
    expect(concerns(season, entry({ link: { type: "task", id: "t-15" } }), "u-alex")).toBe(true);
    expect(concerns(season, entry({ link: { type: "part", id: "bp-halo" } }), "u-alex")).toBe(true);
    expect(concerns(season, entry({ text: "Noa gave FR-9 to Alex" }), "u-alex")).toBe(true);
    expect(concerns(season, entry({ text: "Noa asked Alexandra" }), "u-alex")).toBe(false);
    expect(concerns(season, entry({ link: { type: "part", id: "bp-wheels" } }), "u-alex")).toBe(false);
  });
});

describe("the team's day on the car", () => {
  it("shows who else is on it, the newest stint on each part, and who is stuck", () => {
    const day = teamDay(season, "u-alex");
    expect(day.now.map((session) => session.memberId)).toEqual(["u-noa"]);
    expect(day.parked.map((item) => item.part?.id)).toEqual(["bp-front-wing", "bp-wheels", "bp-body"]);
    expect(day.stuck.map((part) => part.id)).toEqual(["bp-wheels"]);
  });
});

describe("visits", () => {
  beforeEach(() => window.localStorage.clear());

  it("keeps one catch-up through a visit and starts a new one after time away", () => {
    const t0 = 1_000_000_000_000;
    expect(visitSince("s", t0, t0 - 5)).toBe(t0 - 5);
    expect(visitSince("s", t0 + 60_000, 0)).toBe(t0 - 5);
    expect(visitSince("s", t0 + 60_000 + VISIT_GAP_MS + 1, 0)).toBe(t0 + 60_000);
  });

  it("clears the catch-up once read", () => {
    const t0 = 1_000_000_000_000;
    visitSince("s", t0, t0 - 5);
    markSeen("s", t0 + 10);
    expect(visitSince("s", t0 + 20, 0)).toBe(t0 + 10);
  });
});
