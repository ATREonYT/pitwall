import { fill, messages } from "@/lib/messages";
import { secs } from "@/lib/race/format";
import { todayDate } from "@/lib/season/derive";
import type { Id, Season, Sponsor, TrackRun, Version } from "@/lib/season/types";

const t = messages.share;

/**
 * What a team sends outside itself, written from its season. Nothing here names a person: a
 * weekly update goes to parents and newsletters, a report to a sponsor, a card to social media,
 * and the people on a school team are mostly children. The team reads the words before they go.
 */

export interface Section {
  heading: string;
  lines: string[];
}

export interface Written {
  title: string;
  subtitle: string;
  sections: Section[];
  /** The same, as plain text to paste into an email or a newsletter. */
  text: string;
}

const money = (value: number) => value.toLocaleString("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });
const list = (items: string[]) => new Intl.ListFormat("en-GB", { type: "conjunction" }).format(items);
/** Things whose own names may hold an "and" (Axles and bearings), listed with commas alone so they stay apart. */
const commas = (items: string[]) => new Intl.ListFormat("en-GB", { type: "unit", style: "long" }).format(items);

/** Days since Monday, today included as 0. */
function daysIntoWeek(season: Season): number {
  return (todayDate(season).getUTCDay() + 6) % 7;
}

/** The sponsors who have said yes, in the order the team keeps them. */
export function backers(season: Season): Sponsor[] {
  return season.sponsors.filter((sponsor) => sponsor.stage === "pledged" || sponsor.stage === "received");
}

/** The fastest run on the track so far, and the version that ran it. */
export function bestRun(season: Season): { run: TrackRun; version: Version | undefined } | null {
  const run = season.trackRuns.reduce<TrackRun | null>((best, entry) => (!best || entry.timeS < best.timeS ? entry : best), null);
  return run ? { run, version: season.versions.find((entry) => entry.id === run.versionId) } : null;
}

/** How much quicker the best run is than the first version's best, when both have run. */
export function gainedSinceFirst(season: Season): number | null {
  const timed = season.versions.filter((version) => version.bestS > 0);
  const first = timed.at(-1);
  const best = bestRun(season);
  if (!first || !best || first.id === best.run.versionId) return null;
  return Math.round((first.bestS - best.run.timeS) * 1000) / 1000;
}

/** "Regional final in 8 weeks", or in days once it is close. */
export function eventLine(season: Season): string {
  const days = season.team.event.daysOut;
  if (days < 0) return fill(t.common.eventPast, { event: season.team.event.name });
  return days < 14 ? fill(t.common.eventDays, { event: season.team.event.name, days }) : fill(t.common.eventWeeks, { event: season.team.event.name, weeks: Math.round(days / 7) });
}

function asText(title: string, subtitle: string, sections: Section[], footer: string): string {
  const body = sections.filter((section) => section.lines.length > 0).map((section) => [section.heading, ...section.lines.map((line) => `- ${line}`)].join("\n"));
  return [title, subtitle, "", body.join("\n\n"), "", footer].join("\n");
}

/** The week in a few lines: what got done, how the car is going, what comes next, and thanks. */
export function weeklyUpdate(season: Season): Written {
  const w = t.weekly;
  const { team } = season;
  const into = daysIntoWeek(season);
  const done = season.tasks.filter((task) => task.status === "done" && task.doneWeek === team.week);
  const runs = season.trackRuns.filter((run) => run.daysAgo <= into);
  const moved = season.buildLog.filter((entry) => entry.daysAgo <= into && entry.moved && entry.partId);
  const parts = [...new Map(moved.map((entry) => [entry.partId!, entry])).values()].flatMap((entry) => {
    const part = season.build.parts.find((each) => each.id === entry.partId);
    return part ? [fill(w.part, { part: part.name, stage: messages.build.stages[entry.moved!].name.toLowerCase() })] : [];
  });
  const best = bestRun(season);
  const weekBest = runs.reduce<TrackRun | null>((fastest, run) => (!fastest || run.timeS < fastest.timeS ? run : fastest), null);

  const thisWeek: string[] = [];
  if (done.length > 0) thisWeek.push(fill(done.length === 1 ? w.doneOne : w.done, { count: done.length, titles: commas(done.slice(0, 4).map((task) => task.title)) }) + (done.length > 4 ? fill(w.andMore, { count: done.length - 4 }) : ""));
  if (parts.length > 0) thisWeek.push(fill(w.parts, { parts: commas(parts.slice(0, 4)) }));
  if (runs.length > 0) thisWeek.push(fill(runs.length === 1 ? w.runsOne : w.runs, { count: runs.length, best: secs(weekBest!.timeS) }));
  if (thisWeek.length === 0) thisWeek.push(w.quiet);

  const car: string[] = [];
  if (best) car.push(fill(w.best, { time: secs(best.run.timeS), version: best.version?.name ?? best.run.versionId }));
  const gained = gainedSinceFirst(season);
  if (gained !== null && gained > 0) car.push(fill(w.gained, { time: secs(gained) }));

  const coming = season.tasks.filter((task) => task.status !== "done" && task.dueInDays >= 0 && task.dueInDays <= 7).sort((a, b) => a.dueInDays - b.dueInDays);
  const milestone = [...season.milestones].filter((entry) => entry.end >= team.week).sort((a, b) => a.end - b.end)[0];
  const next: string[] = [];
  if (coming.length > 0) next.push(fill(w.coming, { titles: commas(coming.slice(0, 3).map((task) => task.title)) }));
  if (milestone) next.push(fill(w.milestone, { title: milestone.title, week: milestone.end }));

  const thanks = backers(season);
  const sections: Section[] = [
    { heading: w.thisWeek, lines: thisWeek },
    { heading: w.car, lines: car },
    { heading: w.next, lines: next },
    { heading: w.thanks, lines: thanks.length > 0 ? [fill(w.thanksLine, { names: list(thanks.map((sponsor) => sponsor.name)) })] : [] },
  ];
  const title = fill(w.title, { team: team.name, week: team.week });
  const subtitle = fill(w.subtitle, { week: team.week, total: team.totalWeeks, event: eventLine(season) });
  return { title, subtitle, sections, text: asText(title, subtitle, sections, t.powered) };
}

/** For one sponsor: what their support is going to, what the team promised and where it stands. */
export function sponsorReport(season: Season, sponsorId: Id): Written | null {
  const sponsor = season.sponsors.find((entry) => entry.id === sponsorId);
  if (!sponsor) return null;
  const s = t.sponsor;
  const { team } = season;
  const gave = [sponsor.amount > 0 ? money(sponsor.amount) : null, sponsor.inKind || null].filter((entry): entry is string => Boolean(entry));
  const support: string[] = gave.length > 0 ? [fill(s.support, { what: list(gave) })] : [];
  const promised = sponsor.obligations.map((obligation) => fill(obligation.done ? s.promiseDone : s.promiseOpen, { label: obligation.label }));

  const best = bestRun(season);
  const gained = gainedSinceFirst(season);
  const car = [fill(season.versions.length === 1 ? s.versionsOne : s.versions, { count: season.versions.length })];
  if (best) car.push(fill(s.best, { time: secs(best.run.timeS) }) + (gained !== null && gained > 0 ? fill(s.gained, { time: secs(gained) }) : ""));
  const milestone = [...season.milestones].filter((entry) => entry.end >= team.week).sort((a, b) => a.end - b.end)[0];
  const season_ = [fill(s.week, { week: team.week, total: team.totalWeeks }), eventLine(season), ...(milestone ? [fill(s.milestone, { title: milestone.title, week: milestone.end })] : [])];

  const sections: Section[] = [
    { heading: s.yours, lines: support },
    { heading: s.promised, lines: promised },
    { heading: s.car, lines: car },
    { heading: s.season, lines: season_ },
  ];
  const title = fill(s.title, { sponsor: sponsor.name, team: team.name });
  const subtitle = fill(s.subtitle, { week: team.week });
  const footer = `${fill(s.thanks, { team: team.name })}\n${t.powered}`;
  return { title, subtitle, sections, text: asText(title, subtitle, sections, footer) };
}

/** The race card's figures: the best time, how many runs it came from, and against what. */
export interface RaceCardData {
  team: string;
  className: string;
  event: string;
  best: string | null;
  version: string | null;
  runs: number;
  target: string;
  /** Time still to find (positive) or under target (negative), to three places. */
  gap: number | null;
}

export function raceCard(season: Season): RaceCardData {
  const best = bestRun(season);
  return {
    team: season.team.name,
    className: season.team.className,
    event: season.team.event.name,
    best: best ? secs(best.run.timeS) : null,
    version: best?.version?.name ?? null,
    runs: season.trackRuns.length,
    target: secs(season.race.targetS),
    gap: best ? Math.round((best.run.timeS - season.race.targetS) * 1000) / 1000 : null,
  };
}

/** The race card as text, for a caption. */
export function raceCardText(card: RaceCardData): string {
  const r = t.race;
  const lines = [fill(r.textTitle, { team: card.team, event: card.event })];
  if (card.best) lines.push(fill(r.textBest, { time: card.best, runs: card.runs }));
  if (card.gap !== null) lines.push(card.gap > 0 ? fill(r.textToFind, { gap: secs(card.gap) }) : fill(r.textUnder, { gap: secs(-card.gap) }));
  lines.push(t.powered);
  return lines.join("\n");
}
