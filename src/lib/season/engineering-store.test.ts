import { beforeEach, describe, expect, it } from "vitest";
import { checklistCoverage } from "@/lib/season/derive";
import { raceSummary } from "@/lib/race/derive";
import { useSeason } from "@/lib/season/store";

/** The engineering records: what each action writes, and what it changes elsewhere because of it. */
describe("engineering in the season store", () => {
  beforeEach(() => useSeason.getState().reset());
  const state = () => useSeason.getState();

  it("gives a new version the next number and no best time of its own", () => {
    const version = state().addVersion({ name: "v5-pods", notes: "Narrower pods" });
    expect(version.id).toBe("v5");
    expect(version.bestS).toBe(0);
    // The race still reads the car that has run, not the one still in CAD.
    expect(raceSummary(state().season).current?.version.id).toBe("v4");
    state().logRun({ versionId: "v5", timeS: 1.19, reactionS: null, starterId: null, note: "" });
    expect(state().season.versions.find((entry) => entry.id === "v5")?.bestS).toBe(1.19);
    expect(raceSummary(state().season).current?.version.id).toBe("v5");
  });

  it("sets a version's drag to the middle of its figures, and can file the figure as CFD evidence", () => {
    state().logAero({ versionId: "v4", method: "cfd", speedMs: 20, dragN: 0.139, liftN: null, setup: "Same mesh", note: "" }, true);
    const { season } = state();
    expect(season.aero[0]?.dragN).toBe(0.139);
    expect(season.versions.find((entry) => entry.id === "v4")?.dragN).toBeCloseTo(0.142, 3);
    const evidence = season.evidence[0]!;
    expect(season.evidenceTags[evidence.id]).toBe("cfd");
  });

  it("imports runs in one go and lowers the best time when one beats it", () => {
    const count = state().importRuns([
      { versionId: "v4", timeS: 1.196, reactionS: null, note: "", sessionId: "td-4", lane: "1", carId: "car-a" },
      { versionId: "v4", timeS: 1.204, reactionS: 0.17, note: "", sessionId: "td-4", lane: "2", carId: "car-a" },
    ]);
    expect(count).toBe(2);
    expect(state().season.versions.find((entry) => entry.id === "v4")?.bestS).toBe(1.196);
  });

  it("works a best time out again when a run is deleted", () => {
    state().deleteRun("tr-16");
    expect(state().season.versions.find((entry) => entry.id === "v4")?.bestS).toBe(1.201);
  });

  it("keeps a weighing history on the part as well as its mass", () => {
    state().weighPart("bp-body", 31.25);
    const body = state().season.build.parts.find((entry) => entry.id === "bp-body")!;
    expect(body.massG).toBe(31.25);
    expect(body.weighings?.[0]).toMatchObject({ grams: 31.25, stage: "check" });
  });

  it("files a failed machining run with its fix in the handbook, and the run as manufacturing evidence", () => {
    state().logMachiningRun({ versionId: "v4", toolpath: "tp-5", machine: "CNC router", result: "failed", error: "Chatter on the nose", fix: "Climb milling on the finishing pass" });
    const { season } = state();
    expect(season.runs[0]?.toolpath).toBe("tp-5");
    expect(season.handbook[0]).toMatchObject({ auto: true, title: "CNC router: toolpath tp-5 failed" });
    expect(season.evidenceTags[season.evidence[0]!.id]).toBe("manufacturing");
  });

  it("puts a receipt on its budget line and in the enterprise evidence", () => {
    const before = state().season.budget.find((line) => line.key === "materials")!.actual;
    state().addReceipt({ what: "Resin", amount: 24.5, category: "materials" });
    const { season } = state();
    expect(season.budget.find((line) => line.key === "materials")!.actual).toBeCloseTo(before + 24.5, 6);
    expect(season.evidence[0]?.section).toBe("enterprise");
    expect(season.evidenceTags[season.evidence[0]!.id]).toBe("finance");
  });

  it("counts a written lesson towards lessons learned on the checklist", () => {
    const covered = () => checklistCoverage(state().season).find((entry) => entry.key === "pm")!.covered.find((item) => item.tag === "lessons")!.has;
    expect(covered()).toBe(false);
    state().addHandbookPage({ title: "Check the plunge rate", body: "Slow it down on thin walls", linked: null });
    expect(covered()).toBe(true);
  });

  it("keeps who checked which car, rule by rule, on a scrutineering record", () => {
    state().saveSpecRecord("v4", { passed: 9, total: 10, penalty: 2, carId: "car-a", rules: [{ key: "team_number", measured: false, pass: false, penalty: 2 }] });
    const record = state().season.specRecords[0]!;
    expect(record).toMatchObject({ versionId: "v4", carId: "car-a", checkedById: state().season.me });
    expect(record.rules?.[0]).toMatchObject({ key: "team_number", pass: false });
  });

  it("keeps the pre-event list with the team, ticked and unticked", () => {
    state().togglePreEvent("spares");
    expect(state().season.preEvent).toEqual(["spares"]);
    state().togglePreEvent("spares");
    expect(state().season.preEvent).toEqual([]);
  });

  it("uses the version's roll-downs for friction in the race model", () => {
    const summary = raceSummary(state().season);
    expect(summary.friction?.count).toBe(2);
    expect(summary.calibration.friction).toBe(summary.friction?.value);
  });
});
