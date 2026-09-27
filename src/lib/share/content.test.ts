import { beforeEach, describe, expect, it } from "vitest";
import { raceCard, raceCardText, sponsorReport, weeklyUpdate } from "@/lib/share/content";
import { exampleSeason } from "@/lib/season/example";
import type { Season } from "@/lib/season/types";

/** What a team sends outside itself: written from the season, and never naming a person. */
describe("things a team shares", () => {
  let season: Season;
  beforeEach(() => {
    season = exampleSeason();
  });
  const names = (text: string, of: Season) => of.members.filter((member) => new RegExp(`\\b${member.name}\\b`).test(text)).map((member) => member.name);

  it("writes the week without a name in it, with the car, what comes next and thanks", () => {
    const update = weeklyUpdate(season);
    expect(update.title).toBe(`${season.team.name}: week ${season.team.week}`);
    expect(names(update.text, season)).toEqual([]);
    const headings = update.sections.filter((section) => section.lines.length > 0).map((section) => section.heading);
    expect(headings).toEqual(["This week", "The car", "Next", "With thanks"]);
    expect(update.text).toContain("Best time so far 1.198 s, on v4-front-wing");
    expect(update.text).toContain("0.064 s quicker than the first version");
    expect(update.text).toMatch(/Thank you to .+ for their support\./);
    expect(update.text.trim().endsWith("Powered by SubOne")).toBe(true);
  });

  it("keeps parts whose names hold an 'and' apart", () => {
    const update = weeklyUpdate(season);
    const workshop = update.sections[0]!.lines.find((line) => line.startsWith("In the workshop"));
    if (workshop) expect(workshop).not.toMatch(/ and [A-Z][a-z]+ and /);
  });

  it("says so when a week was quiet", () => {
    const quiet: Season = { ...season, tasks: season.tasks.map((task) => ({ ...task, doneWeek: undefined })), trackRuns: [], buildLog: [] };
    expect(weeklyUpdate(quiet).sections[0]!.lines).toEqual(["A quieter week, spent on the work in hand."]);
  });

  it("tells a sponsor what their support went to and where each promise stands", () => {
    const sponsor = season.sponsors.find((entry) => entry.obligations.length > 0 && (entry.stage === "received" || entry.stage === "pledged"))!;
    const report = sponsorReport(season, sponsor.id)!;
    expect(report.title).toBe(`${sponsor.name} and ${season.team.name}`);
    for (const obligation of sponsor.obligations) expect(report.text).toContain(`${obligation.label}: ${obligation.done ? "done" : "still to come"}`);
    expect(names(report.text, season)).toEqual([]);
    expect(report.text).not.toContain(sponsor.contact);
    expect(sponsorReport(season, "nobody")).toBeNull();
  });

  it("puts the best time on the race card, with the runs behind it and the time still to find", () => {
    const card = raceCard(season);
    expect(card).toMatchObject({ team: season.team.name, best: "1.198", runs: season.trackRuns.length, target: "1.150" });
    expect(card.gap).toBeCloseTo(0.048, 3);
    expect(raceCardText(card)).toBe(`${season.team.name} at the ${season.team.event.name}\nBest time 1.198 s, from ${season.trackRuns.length} runs\n0.048 s still to find\nPowered by SubOne`);
    const none = raceCard({ ...season, trackRuns: [] });
    expect(none.best).toBeNull();
  });
});
