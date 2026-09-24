import { describe, expect, it } from "vitest";
import { composeDigest, digestText } from "@/lib/season/digest";
import { exampleSeason } from "@/lib/season/example";

const season = exampleSeason();

describe("the weekly digest", () => {
  it("gives a member their week, their next tasks and the team's", () => {
    const digest = composeDigest(season, "u-alex");
    expect(digest.subject).toMatch(/^Falcon Racing, week 6: /);
    expect(digest.sections.map((section) => section.title)).toEqual(expect.arrayContaining(["Your week", "Next for you", "The team"]));
    expect(digestText(digest)).toContain("Hello Alex,");
  });

  it("keeps chat, check-in text and names beside stuck work out of a teacher's", () => {
    const teacher = { id: "u-teacher", name: "Ms Reed", email: "reed@example.com", role: "teacher" as const, job: "Teacher", joinedWeek: 1 };
    const withTeacher = { ...season, members: [...season.members, teacher] };
    const text = digestText(composeDigest(withTeacher, "u-teacher"));
    for (const message of withTeacher.messages) expect(text).not.toContain(message.body);
    for (const checkin of withTeacher.checkins) {
      for (const said of [checkin.done, checkin.doing, checkin.stuck].filter((value) => value.trim().length > 12)) expect(text).not.toContain(said);
    }
    expect(text).not.toContain("Your week");
    expect(text).not.toContain("bearings will not press");
    expect(text).toMatch(/people checked in this week/);
  });

  it("never exclaims or counts a streak", () => {
    const text = digestText(composeDigest(season, "u-maya"));
    expect(text).not.toMatch(/!|streak/i);
  });
});

describe("quiet hours", async () => {
  const { inQuietHours } = await import("@/lib/season/prefs");
  it("run past midnight when they start late", () => {
    const quiet = { from: "21:00", to: "07:00" };
    expect(inQuietHours(quiet, new Date(2026, 8, 24, 22, 30))).toBe(true);
    expect(inQuietHours(quiet, new Date(2026, 8, 24, 6, 59))).toBe(true);
    expect(inQuietHours(quiet, new Date(2026, 8, 24, 7, 0))).toBe(false);
    expect(inQuietHours({ from: "12:00", to: "13:00" }, new Date(2026, 8, 24, 12, 30))).toBe(true);
  });
});
