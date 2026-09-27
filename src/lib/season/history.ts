import { sameLink } from "@/lib/season/comments";
import type { ActivityEntry, LinkRef, Season } from "@/lib/season/types";

/**
 * Talk rather than change: chat (which teachers never see), comments (shown in their own threads
 * beside the history) and nudges. None of them changed the thing.
 */
const TALK = new Set<ActivityEntry["kind"]>(["commented", "comment", "nudge"]);

/**
 * What happened to one thing, newest first: each change, who made it, and the reason when they
 * gave one. It is read from the team's activity, so it reaches back as far as the activity keeps.
 */
export function historyOf(season: Season, on: LinkRef): ActivityEntry[] {
  // A stint on a part is kept twice, as the part's own record and in the team's activity. The
  // part's history shows the record, which knows how long it took, so the copy is left out here.
  const stints = on.type === "part" ? season.buildLog.filter((entry) => entry.partId === on.id && entry.text) : [];
  return season.activity
    .filter((entry) => !TALK.has(entry.kind) && sameLink(entry.link, on))
    .filter((entry) => !(entry.kind === "build" && stints.some((stint) => entry.text.includes(stint.text))))
    .sort((x, y) => (y.at ?? 0) - (x.at ?? 0));
}
