import type { Id, JobCover, Member, TeamJob } from "@/lib/season/types";
import { isObserver } from "@/lib/season/roles";

/**
 * The five jobs every team has and who covers them. One person often holds two or three, and the
 * risk that matters is a job with nobody behind it, because the week its holder is ill or sitting
 * exams is the week it stops.
 */

export const JOBS: readonly TeamJob[] = ["manager", "design", "manufacturing", "graphics", "resources"];

export const BLANK_COVER: JobCover[] = JOBS.map((job) => ({ job, holderId: null, backupId: null }));

/** Stored cover made safe: all five jobs, in order, whatever an older copy saved. */
export function normalizeCover(value: unknown): JobCover[] {
  const list = Array.isArray(value) ? value : [];
  return JOBS.map((job) => {
    const found = list.find((entry): entry is JobCover => Boolean(entry) && typeof entry === "object" && (entry as JobCover).job === job);
    return { job, holderId: typeof found?.holderId === "string" ? found.holderId : null, backupId: typeof found?.backupId === "string" ? found.backupId : null };
  });
}

export interface CoverGaps {
  unheld: TeamJob[];
  noBackup: TeamJob[];
  /** Jobs whose backup is the holder themself, which is no backup at all. */
  same: { job: TeamJob; memberId: Id }[];
}

/** What the team's cover leaves open. Someone who has left the team covers nothing. */
export function coverGaps(cover: readonly JobCover[], members: readonly Member[]): CoverGaps {
  const onTeam = (id: Id | null) => id !== null && members.some((member) => member.id === id && !isObserver(member.role));
  const unheld = cover.filter((entry) => !onTeam(entry.holderId)).map((entry) => entry.job);
  return {
    unheld,
    noBackup: cover.filter((entry) => onTeam(entry.holderId) && (!onTeam(entry.backupId) || entry.backupId === entry.holderId)).map((entry) => entry.job),
    same: cover.filter((entry) => onTeam(entry.holderId) && entry.backupId === entry.holderId).map((entry) => ({ job: entry.job, memberId: entry.holderId! })),
  };
}

/** The jobs one person holds, in the usual order. */
export function jobsOf(cover: readonly JobCover[], memberId: Id): TeamJob[] {
  return cover.filter((entry) => entry.holderId === memberId).map((entry) => entry.job);
}
