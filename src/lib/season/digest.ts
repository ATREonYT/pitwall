import { formatMinutes } from "@/components/build/time";
import { carProgress } from "@/lib/build/model";
import { fill, messages } from "@/lib/messages";
import { raceSummary } from "@/lib/race/derive";
import { secs } from "@/lib/race/format";
import { nextUp } from "@/lib/season/plan";
import type { Id, Season } from "@/lib/season/types";
import { warningText } from "@/lib/season/warning-text";
import { warnings } from "@/lib/season/warnings";
import { isObserver } from "@/lib/season/roles";

const d = messages.digest;

export interface DigestSection {
  title: string;
  lines: string[];
}

export interface Digest {
  to: Id;
  subject: string;
  greeting: string;
  intro: string;
  sections: DigestSection[];
  footer: string;
}

function due(days: number): string {
  if (days < 0) return d.due.overdue;
  if (days === 0) return d.due.today;
  if (days === 1) return d.due.tomorrow;
  return fill(d.due.days, { days });
}

/**
 * The weekly email for one person: their own week, what is next for them, and the team's. A
 * teacher's has the team's progress and nothing the team said to each other: no chat, no check-in
 * text, no names beside who is stuck. It is one summary a week, never a nudge to open the app.
 */
export function composeDigest(season: Season, memberId: Id): Digest {
  const member = season.members.find((entry) => entry.id === memberId);
  const teacher = isObserver(member?.role);
  const week = season.team.week;
  const summary = raceSummary(season);
  const headline = Number.isFinite(summary.gapS)
    ? summary.gapS > 0
      ? fill(d.headlineGap, { gap: secs(summary.gapS) })
      : fill(d.headlineUnder, { target: secs(summary.targetS) })
    : fill(d.headlineEvent, { days: season.team.event.daysOut, event: season.team.event.name.toLowerCase() });
  const sections: DigestSection[] = [];

  if (!teacher) {
    const finished = season.tasks.filter((task) => task.assigneeId === memberId && task.status === "done" && task.doneWeek === week).length;
    const stints = season.buildLog.filter((entry) => entry.memberId === memberId && entry.daysAgo <= 6);
    const minutes = stints.reduce((sum, entry) => sum + entry.minutes, 0);
    sections.push({
      title: d.you,
      lines: [
        finished === 0 ? d.youFinishedNone : finished === 1 ? d.youFinishedOne : fill(d.youFinished, { count: finished }),
        ...(stints.length > 0 ? [fill(stints.length === 1 ? d.youCarOne : d.youCar, { time: formatMinutes(minutes), count: stints.length })] : []),
      ],
    });
    const queue = nextUp(season, memberId);
    const next = [queue.focus, ...queue.then].filter((task): task is NonNullable<typeof task> => task !== null);
    sections.push({ title: d.next, lines: next.length === 0 ? [d.nextNone] : next.map((task) => fill(d.nextTask, { key: task.key, title: task.title, due: due(task.dueInDays) })) });
  }

  const runs = season.trackRuns.filter((run) => run.daysAgo <= 6);
  const progress = carProgress(season.build.parts);
  const teamFinished = season.tasks.filter((task) => task.status === "done" && task.doneWeek === week).length;
  const people = season.members.filter((entry) => !isObserver(entry.role));
  const checkedIn = new Set(season.checkins.filter((checkin) => checkin.week === week).map((checkin) => checkin.memberId)).size;
  sections.push({
    title: d.team,
    lines: [
      runs.length > 0 ? fill(d.teamRuns, { count: runs.length, best: secs(Math.min(...runs.map((run) => run.timeS))), target: secs(season.race.targetS) }) : d.teamNoRuns,
      fill(d.teamParts, { share: Math.round(progress.share * 100), done: progress.done, total: progress.total }),
      teamFinished === 0 ? d.teamTasksNone : teamFinished === 1 ? d.teamTasksOne : fill(d.teamTasks, { count: teamFinished }),
      season.team.event.set === false ? d.teamEventUnset : fill(d.teamEvent, { days: season.team.event.daysOut, event: season.team.event.name.toLowerCase(), deadline: season.team.event.deadlineDaysOut }),
      ...(teacher ? [fill(d.teamCheckins, { count: checkedIn, total: people.length })] : []),
    ],
  });

  const stuck = season.build.parts.filter((part) => !part.done && part.stuck.trim() !== "");
  if (stuck.length > 0 && !teacher) {
    sections.push({ title: d.stuck, lines: stuck.map((part) => fill(d.stuckLine, { name: season.members.find((entry) => entry.id === part.ownerId)?.name ?? "", part: part.name, stuck: part.stuck })) });
  }
  const attention = warnings(season).slice(0, 3);
  if (attention.length > 0) sections.push({ title: d.attention, lines: attention.map(warningText) });

  return {
    to: memberId,
    subject: fill(d.subject, { team: season.team.name, week, headline }),
    greeting: fill(d.greeting, { name: member?.name ?? "" }),
    intro: teacher ? d.introTeacher : d.intro,
    sections,
    footer: d.footer,
  };
}

/** The same email as plain text, which is what goes out and what the preview shows. */
export function digestText(digest: Digest): string {
  return [digest.greeting, "", digest.intro, ...digest.sections.flatMap((section) => ["", section.title, ...section.lines.map((line) => `- ${line}`)]), "", digest.footer].join("\n");
}
