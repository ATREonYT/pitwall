import { fill, messages } from "@/lib/messages";
import { secs } from "@/lib/race/format";
import { commentCount, sameLink } from "@/lib/season/comments";
import { runNumber } from "@/lib/season/links";
import type { BuildPart, Id, LinkRef, Season, Task, TrackRun, Version } from "@/lib/season/types";

const t = messages.workspace.connected;

export type ConnectionKind = "part" | "version" | "run" | "gain" | "task" | "comments" | "evidence" | "handbook" | "milestone";

/** One thing connected to the one on screen, as a chip that opens it. */
export interface Connection {
  key: string;
  kind: ConnectionKind;
  label: string;
  /** A figure or a state beside the label: "1.198 s", "done". */
  detail?: string;
  /** What it opens, when it has a drawer or a page of its own. */
  link?: LinkRef;
  /** Where to go instead, for things that live on a page. */
  href?: string;
  /** A change in time, which reads well when it is faster. */
  faster?: boolean;
  /** The full name, for a pointer resting on it. */
  title?: string;
}

/**
 * Everything the thing on screen touches, in two parts: `chain` is the path a change takes to the
 * clock (a part, the version that changed it, that version's best run, the time it gained), and
 * `around` is the work and the talk about it (tasks, comments, evidence, handbook pages).
 */
export interface Connections {
  chain: Connection[];
  around: Connection[];
}

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Whether a piece of text names something, as a whole word in any case: "v4", "front wing". */
const names = (text: string, name: string) => name.trim().length > 1 && new RegExp(`(^|[^\\w])${escape(name.trim())}(?![\\w])`, "i").test(text);

/** The fastest run of a version, if it has run. */
export function bestRunOf(season: Season, versionId: Id): TrackRun | undefined {
  return season.trackRuns.filter((run) => run.versionId === versionId).reduce<TrackRun | undefined>((best, run) => (!best || run.timeS < best.timeS ? run : best), undefined);
}

/** The version before this one that has a time to compare with. */
function timedBefore(season: Season, versionId: Id): Version | undefined {
  const index = season.versions.findIndex((entry) => entry.id === versionId);
  return index < 0 ? undefined : season.versions.slice(index + 1).find((entry) => entry.bestS > 0);
}

/** "−0.014 s" against the version before, as a chip, when both have run. */
function gain(season: Season, versionId: Id, time: number): Connection | null {
  const before = timedBefore(season, versionId);
  if (!before || !(time > 0)) return null;
  const delta = Math.round((time - before.bestS) * 1000) / 1000;
  return { key: `gain-${versionId}`, kind: "gain", label: `${delta < 0 ? "−" : delta > 0 ? "+" : "±"}${secs(Math.abs(delta))} s`, detail: fill(t.against, { version: before.id }), link: { type: "version", id: before.id }, faster: delta < 0 };
}

const versionChip = (version: Version, detail?: string): Connection => ({ key: `version-${version.id}`, kind: "version", label: version.id, detail, title: `${version.id} · ${version.name}`, link: { type: "version", id: version.id } });
const runChip = (run: TrackRun): Connection => ({ key: `run-${run.id}`, kind: "run", label: fill(t.run, { n: runNumber(run.id) }), detail: `${secs(run.timeS)} s`, link: { type: "run", id: run.id } });
const taskChip = (task: Task): Connection => ({ key: `task-${task.id}`, kind: "task", label: task.key, detail: messages.workspace.status[task.status], link: { type: "task", id: task.id } });
const partChip = (part: BuildPart): Connection => ({ key: `part-${part.id}`, kind: "part", label: part.name, link: { type: "part", id: part.id } });

/** The versions whose change list names a part, newest first: where the part changed. */
function versionsChanging(season: Season, part: BuildPart): Version[] {
  return season.versions.filter((version) => names(version.changelog, part.name));
}

/** Tasks made from a comment on the thing. */
function tasksFromComments(season: Season, on: LinkRef): Task[] {
  const ids = new Set(season.comments.filter((comment) => comment.taskId && sameLink(comment.on, on)).map((comment) => comment.taskId!));
  return season.tasks.filter((task) => ids.has(task.id));
}

/** The talk and the record around a thing: its comments, the evidence and handbook pages filed on it. */
function aroundOf(season: Season, on: LinkRef, tasks: Task[]): Connection[] {
  const around: Connection[] = [];
  // Open work first, finished work after it, and each task once.
  const seen = new Set<Id>();
  const ordered = [...tasks.filter((task) => task.status !== "done"), ...tasks.filter((task) => task.status === "done")].filter((task) => !seen.has(task.id) && seen.add(task.id));
  around.push(...ordered.map(taskChip));
  const { total } = commentCount(season, on);
  if (total > 0) around.push({ key: "comments", kind: "comments", label: total === 1 ? t.commentOne : fill(t.comments, { count: total }) });
  for (const evidence of season.evidence.filter((entry) => sameLink(entry.linked, on))) around.push({ key: `evidence-${evidence.id}`, kind: "evidence", label: evidence.title, href: "/app/portfolio" });
  for (const page of season.handbook.filter((entry) => sameLink(entry.linked, on))) around.push({ key: `handbook-${page.id}`, kind: "handbook", label: page.title, href: "/app/team#handbook" });
  return around;
}

/**
 * What a part, a version, a run or a task is connected to. A change is only credited with time
 * when the version's change list names the part: a part that was not changed never claims the gain.
 */
export function connectionsOf(season: Season, on: LinkRef): Connections {
  switch (on.type) {
    case "part": {
      const part = season.build.parts.find((entry) => entry.id === on.id);
      if (!part) return { chain: [], around: [] };
      const chain: Connection[] = [];
      const changed = versionsChanging(season, part)[0];
      if (changed) {
        chain.push(versionChip(changed));
        const best = bestRunOf(season, changed.id);
        if (best) chain.push(runChip(best));
        const gained = best ? gain(season, changed.id, best.timeS) : null;
        if (gained) chain.push(gained);
      } else {
        const building = season.versions.find((entry) => entry.id === season.build.versionId);
        if (building) chain.push(versionChip(building, t.buildingFor));
      }
      const tasks = [...tasksFromComments(season, on), ...season.tasks.filter((task) => names(task.title, part.name))];
      return { chain, around: aroundOf(season, on, tasks) };
    }
    case "version": {
      const version = season.versions.find((entry) => entry.id === on.id);
      if (!version) return { chain: [], around: [] };
      const chain: Connection[] = season.build.parts.filter((part) => names(version.changelog, part.name)).map(partChip);
      const best = bestRunOf(season, version.id);
      if (best) chain.push(runChip(best));
      const gained = best ? gain(season, version.id, best.timeS) : null;
      if (gained) chain.push(gained);
      const tasks = [...tasksFromComments(season, on), ...season.tasks.filter((task) => names(task.title, version.id))];
      return { chain, around: aroundOf(season, on, tasks) };
    }
    case "run": {
      const run = season.trackRuns.find((entry) => entry.id === on.id);
      if (!run) return { chain: [], around: [] };
      const version = season.versions.find((entry) => entry.id === run.versionId);
      const chain: Connection[] = version ? [...season.build.parts.filter((part) => names(version.changelog, part.name)).map(partChip), versionChip(version)] : [];
      const gained = gain(season, run.versionId, run.timeS);
      if (gained) chain.push(gained);
      return { chain, around: aroundOf(season, on, tasksFromComments(season, on)) };
    }
    case "task": {
      const task = season.tasks.find((entry) => entry.id === on.id);
      if (!task) return { chain: [], around: [] };
      const chain: Connection[] = [];
      // Where it came from, when it was made from a comment.
      const source = season.comments.find((comment) => comment.taskId === task.id);
      if (source?.on.type === "version") {
        const version = season.versions.find((entry) => entry.id === source.on.id);
        if (version) chain.push(versionChip(version, t.fromComment));
      } else if (source?.on.type === "part") {
        const part = season.build.parts.find((entry) => entry.id === source.on.id);
        if (part) chain.push({ ...partChip(part), detail: t.fromComment });
      } else if (source?.on.type === "run") {
        const run = season.trackRuns.find((entry) => entry.id === source.on.id);
        if (run) chain.push({ ...runChip(run), detail: t.fromComment });
      }
      for (const part of season.build.parts.filter((entry) => names(task.title, entry.name))) if (!chain.some((chip) => chip.key === `part-${part.id}`)) chain.push(partChip(part));
      for (const version of season.versions.filter((entry) => names(task.title, entry.id))) if (!chain.some((chip) => chip.key === `version-${version.id}`)) chain.push(versionChip(version));
      const milestone = season.milestones.find((entry) => entry.id === task.milestoneId);
      const around: Connection[] = [];
      if (milestone) around.push({ key: `milestone-${milestone.id}`, kind: "milestone", label: milestone.title, link: { type: "milestone", id: milestone.id } });
      const blockers = season.tasks.filter((entry) => task.blockedBy.includes(entry.id));
      const waiting = season.tasks.filter((entry) => entry.blockedBy.includes(task.id));
      around.push(...blockers.map((entry) => ({ ...taskChip(entry), detail: t.blocking })), ...waiting.map((entry) => ({ ...taskChip(entry), detail: t.waiting })));
      return { chain, around: [...around, ...aroundOf(season, on, [])] };
    }
    default:
      return { chain: [], around: [] };
  }
}
