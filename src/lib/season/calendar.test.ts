import { describe, expect, it } from "vitest";
import { addMonths, byDay, calendarEntries, dayKey, daysBetween, dueTomorrow, isWeekend, monthMatrix, overdue, startOfDay, weekdayName } from "@/lib/season/calendar";
import { todayDate, addDays } from "@/lib/season/derive";
import { exampleSeason, exampleSettings } from "@/lib/season/example";

const season = exampleSeason();
const settings = exampleSettings();
const entries = calendarEntries(season, settings.blackouts);
const today = todayDate(season);

describe("calendar entries", () => {
  it("puts everything on a real day", () => {
    expect(entries.length).toBeGreaterThan(10);
    for (const entry of entries) expect(dayKey(entry.date)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("comes back in date order", () => {
    const times = entries.map((entry) => entry.date.getTime());
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  it("names the person in charge of every milestone", () => {
    const milestones = entries.filter((entry) => entry.kind === "milestone");
    expect(milestones).toHaveLength(season.milestones.length);
    for (const entry of milestones) expect(entry.ownerName).not.toBe("");
  });

  it("carries the job as well as the name, because a plan is written in jobs", () => {
    const cad = entries.find((entry) => entry.title === "CAD freeze");
    expect(cad?.ownerName).toBe("Noa");
    expect(cad?.detail).toBe("Design");
  });

  it("leaves an unassigned task without an owner rather than inventing one", () => {
    const orphan = season.tasks.find((task) => task.assigneeId === null && task.status !== "done");
    if (!orphan) return;
    expect(entries.find((entry) => entry.id === `t:${orphan.id}`)?.ownerName).toBe("");
  });

  it("gives a booking the time of day it starts", () => {
    const booking = entries.find((entry) => entry.kind === "booking");
    expect(booking?.time).toMatch(/^\d{2}:00$/);
  });

  it("leaves finished tasks off, because a calendar is what is still coming", () => {
    const done = season.tasks.filter((task) => task.status === "done").map((task) => `t:${task.id}`);
    for (const id of done) expect(entries.find((entry) => entry.id === id)).toBeUndefined();
  });

  it("puts the deadline before the event", () => {
    const deadline = entries.find((entry) => entry.id === "e:deadline")!;
    const event = entries.find((entry) => entry.id === "e:event")!;
    expect(deadline.date.getTime()).toBeLessThan(event.date.getTime());
  });
});

describe("reminders", () => {
  it("finds what lands tomorrow and nothing else", () => {
    const tomorrow = dueTomorrow(entries, today);
    for (const entry of tomorrow) expect(daysBetween(today, entry.date)).toBe(1);
  });

  it("never reminds about an exam week, which is not a thing you do", () => {
    expect(dueTomorrow(entries, today).some((entry) => entry.kind === "blackout")).toBe(false);
  });

  it("matches what a day lookup returns for tomorrow", () => {
    const key = dayKey(addDays(startOfDay(today), 1));
    const onThatDay = (byDay(entries).get(key) ?? []).filter((entry) => !entry.done && entry.kind !== "blackout");
    expect(dueTomorrow(entries, today).map((entry) => entry.id).sort()).toEqual(onThatDay.map((entry) => entry.id).sort());
  });

  it("counts anything still open whose day has gone as overdue", () => {
    for (const entry of overdue(entries, today)) {
      expect(entry.date.getTime()).toBeLessThan(startOfDay(today).getTime());
      expect(entry.done).toBe(false);
      expect(entry.judged).toBe(true);
    }
  });

  it("leaves milestones out, because the warnings engine already says that better", () => {
    expect(overdue(entries, today).every((entry) => entry.kind === "task")).toBe(true);
  });

  it("matches the overdue figure the rest of the app shows, exactly", () => {
    const tasksLate = season.tasks.filter((task) => task.status !== "done" && task.dueInDays < 0).length;
    expect(overdue(entries, today)).toHaveLength(tasksLate);
  });
});

describe("the month grid", () => {
  const month = new Date(Date.UTC(2026, 8, 1));

  it("is always six weeks, so paging never moves the grid under you", () => {
    for (let delta = -6; delta <= 6; delta += 1) {
      const grid = monthMatrix(addMonths(month, delta));
      expect(grid).toHaveLength(6);
      for (const week of grid) expect(week).toHaveLength(7);
    }
  });

  it("starts every week on a Monday", () => {
    for (const week of monthMatrix(month)) expect(weekdayName(week[0]!)).toBe("Monday");
  });

  it("runs without a gap or a repeat", () => {
    const days = monthMatrix(month).flat();
    for (let i = 1; i < days.length; i += 1) expect(daysBetween(days[i - 1]!, days[i]!)).toBe(1);
  });

  it("contains the whole month it is for", () => {
    const keys = new Set(monthMatrix(month).flat().map(dayKey));
    for (let day = 1; day <= 30; day += 1) expect(keys.has(dayKey(new Date(Date.UTC(2026, 8, day))))).toBe(true);
  });

  it("knows which days are the weekend", () => {
    const week = monthMatrix(month)[0]!;
    expect(week.map(isWeekend)).toEqual([false, false, false, false, false, true, true]);
  });
});
