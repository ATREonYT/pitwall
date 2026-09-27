import { fill, messages } from "@/lib/messages";
import type { LinkRef, Season } from "@/lib/season/types";

const t = messages.workspace.links;

/** A run's number as the team says it: "tr-18" is run 18. */
export function runNumber(id: string): string {
  return /(\d+)$/.exec(id)?.[1] ?? id;
}

/**
 * What a link points at, in the words the team uses for it: "FR-12 Book the CNC slot", "Front
 * wing", "v4 · front wing", "Run 18 on v4". Something that has gone says so rather than show an id.
 */
export function linkTitle(season: Season, link: LinkRef): string {
  switch (link.type) {
    case "task": {
      const task = season.tasks.find((entry) => entry.id === link.id);
      return task ? `${task.key} ${task.title}` : t.gone;
    }
    case "part":
      return season.build.parts.find((entry) => entry.id === link.id)?.name ?? t.gone;
    case "version": {
      const version = season.versions.find((entry) => entry.id === link.id);
      return version ? `${version.id} · ${version.name}` : t.gone;
    }
    case "run": {
      const run = season.trackRuns.find((entry) => entry.id === link.id);
      return run ? fill(t.run, { n: runNumber(run.id), version: run.versionId, time: run.timeS.toFixed(3) }) : t.gone;
    }
    case "sponsor":
      return season.sponsors.find((entry) => entry.id === link.id)?.name ?? t.gone;
    case "milestone":
      return season.milestones.find((entry) => entry.id === link.id)?.title ?? t.gone;
    case "checkin":
      return t.checkin;
  }
}

/** A short name for it, for a line of text: "FR-12", "Front wing", "v4", "run 18". */
export function linkShort(season: Season, link: LinkRef): string {
  switch (link.type) {
    case "task":
      return season.tasks.find((entry) => entry.id === link.id)?.key ?? t.gone;
    case "version":
      return link.id;
    case "run":
      return fill(t.runShort, { n: runNumber(link.id) });
    default:
      return linkTitle(season, link);
  }
}
