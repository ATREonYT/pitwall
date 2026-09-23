"use client";

import { create } from "zustand";
import { exampleSeason } from "@/lib/season/example";
import { fill, messages } from "@/lib/messages";
import { parseCommand, parseWhen, type CommandResult } from "@/lib/season/commands";
import { buildSetup, playCopy, schedule, type FitReport, type SetupInput } from "@/lib/season/plan";
import { nextStage } from "@/lib/build/model";
import type { ActivityEntry, BuildLogEntry, BuildPart, BuildProcess, BuildStage, ChannelWeek, Checkin, Evidence, Id, LinkRef, Message, PartKind, Post, PostStatus, Season, SpecRecord, Sponsor, Task, TaskStatus, TrackRun, Version } from "@/lib/season/types";

/**
 * The season in the browser. Actions are optimistic and synchronous; the tickets add the
 * server round trip behind each one without changing the call sites.
 */
interface SeasonState {
  season: Season;
  /** Tasks the signed-in person put off for now. They go to the back of their queue, not away. */
  later: Id[];
  putOff: (id: Id) => void;
  /** Plans playbook steps as dated, owned tasks, and says how the plan fits the team's hours. */
  planPlays: (ids: string[]) => FitReport;
  /** Marks a step done without a task, leaves it out, or clears the mark. */
  markPlay: (id: string, mark: "done" | "skip" | null) => void;
  /** Sets the season up from the playbook, for a team starting out or part of the way through. */
  setupSeason: (input: SetupInput) => FitReport;
  /** Shows or hides the steps winning teams add. */
  setStretch: (on: boolean) => void;
  completeTask: (id: Id) => void;
  setTaskStatus: (id: Id, status: TaskStatus) => void;
  assignTask: (id: Id, memberId: Id | null) => void;
  /** Title and description, from the drawer. */
  editTask: (id: Id, patch: { title?: string; description?: string }) => void;
  /** Days from today; the board and the warnings recompute from it. */
  setTaskDue: (id: Id, dueInDays: number) => void;
  setTaskEstimate: (id: Id, estimateMin: number) => void;
  /** Posts into the task's thread, opening one if the task has none yet. */
  commentOnTask: (id: Id, body: string) => void;
  /** Asks the task's owner where it stands, in the task's own thread. */
  nudgeTask: (id: Id) => void;
  addTask: (input: { title: string; milestoneId: Id; assigneeId: Id | null; estimateMin: number; dueInDays: number; priority?: Task["priority"] }) => Task;
  submitCheckin: (input: { done: string; doing: string; stuck: string }) => void;
  toggleObligation: (sponsorId: Id, index: number) => void;
  setSponsorStage: (sponsorId: Id, stage: Sponsor["stage"]) => void;
  saveSpecRecord: (versionId: Id, result: { passed: number; total: number; penalty: number }) => void;
  addVersion: (input: { name: string; notes: string }) => Version;
  /** A run off the timing gate. A faster run becomes its version's best time. */
  logRun: (input: { versionId: Id; timeS: number; reactionS: number | null; starterId: Id | null; note: string }) => TrackRun;
  /** One go on the reaction trainer for whoever is signed in; null is a jump start. */
  recordStart: (ms: number | null) => void;
  setRaceTarget: (targetS: number) => void;
  /** Puts a part at a stage; `done` says the last stage is passed as well. */
  setPartStage: (partId: Id, stage: BuildStage, done?: boolean) => void;
  updatePart: (partId: Id, patch: Partial<Pick<BuildPart, "ownerId" | "next" | "waiting" | "stuck" | "massG" | "name" | "count" | "process">>) => void;
  addPart: (input: { name: string; kind: PartKind; process: BuildProcess; count: number; ownerId: Id | null }) => BuildPart;
  /**
   * What someone just did on the car, in a line: it goes on the part's history and the team's
   * momentum, can move the part on a stage, and can go to the portfolio as evidence.
   */
  logWork: (input: { partId: Id | null; minutes: number; text: string; moveOn: boolean; evidence: boolean; next?: string; stuck?: string }) => BuildLogEntry;
  /** Starts a stint of work on a part, with what will be done by the end of it. One at a time each. */
  startSession: (input: { partId: Id | null; goal: string }) => void;
  /** Stops my stint without logging anything. Logging work ends it too. */
  endSession: () => void;
  addSponsor: (input: { name: string; contact: string; stage: Sponsor["stage"]; amount: number }) => void;
  inviteTeacher: (email: string) => void;
  regenerateCode: () => string;
  updateProfile: (input: { name: string }) => void;
  addBlackout: (input: { from: string; to: string; reason: string }) => void;
  removeBlackout: (id: Id) => void;
  toggleObjective: (id: Id) => void;
  addChannelWeek: (channelId: Id, week: ChannelWeek) => void;
  addPost: (post: Omit<Post, "id">) => void;
  setPostStatus: (id: Id, status: PostStatus) => void;
  addEvidence: (input: { type: Evidence["type"]; title: string; section: Evidence["section"]; linked: LinkRef | null }) => Evidence;
  /** Sends a message, or runs the slash command it starts with. */
  sendMessage: (channelId: Id, body: string) => CommandResult;
  markRead: (channelId: Id) => void;
  reset: () => void;
}

let counter = 100;
const nextId = (prefix: string) => `${prefix}-${(counter += 1)}`;

const a = messages.workspace.activity;

/** One trail entry, newest first. Every action that changes something the team can see writes one. */
function logged(season: Season, kind: ActivityEntry["kind"], text: string, link: LinkRef | null = null): Season {
  const entry: ActivityEntry = { id: nextId("a"), byId: season.me, when: messages.workspace.now, kind, text, link };
  return { ...season, activity: [entry, ...season.activity].slice(0, 60) };
}

const nameOf = (season: Season, id: Id | null) => season.members.find((member) => member.id === id)?.name ?? "";

function nextKey(season: Season): string {
  const max = season.tasks.reduce((best, task) => Math.max(best, Number(task.key.split("-")[1] ?? 0)), 0);
  return `${season.team.prefix}-${max + 1}`;
}

export const useSeason = create<SeasonState>((set, get) => ({
  season: exampleSeason(),
  later: [],

  putOff: (id) => set((state) => ({ later: [...state.later.filter((entry) => entry !== id), id] })),

  planPlays: (ids) => {
    const season = get().season;
    const { tasks, milestones, report } = schedule(season, ids);
    if (tasks.length === 0) return report;
    const who = nameOf(season, season.me);
    const text = tasks.length === 1 ? fill(a.plannedOne, { who, title: tasks[0]!.title }) : fill(a.planned, { who, count: tasks.length });
    const next = { ...season, tasks: [...season.tasks, ...tasks], milestones: [...season.milestones, ...milestones] };
    set({ season: logged(next, "created", text, tasks.length === 1 ? { type: "task", id: tasks[0]!.id } : null) });
    return report;
  },

  markPlay: (id, mark) =>
    set((state) => {
      const marks = { ...state.season.playbook.marks };
      if (mark) marks[id] = mark;
      else delete marks[id];
      const season = { ...state.season, playbook: { ...state.season.playbook, marks } };
      const title = playCopy(id)?.title ?? id;
      if (!mark) return { season };
      return { season: logged(season, "status", fill(mark === "done" ? a.marked : a.skipped, { who: nameOf(season, season.me), title })) };
    }),

  setStretch: (on) => set((state) => ({ season: { ...state.season, playbook: { ...state.season.playbook, stretch: on } } })),

  setupSeason: (input) => {
    const { season, report } = buildSetup(get().season, input);
    set({ later: [], season: logged(season, "created", fill(a.setup, { who: nameOf(season, season.me), count: report.count })) });
    return report;
  },

  completeTask: (id) => get().setTaskStatus(id, "done"),

  setTaskStatus: (id, status) =>
    set((state) => {
      const task = state.season.tasks.find((entry) => entry.id === id);
      if (!task || task.status === status) return state;
      let season = { ...state.season, tasks: state.season.tasks.map((entry) => (entry.id === id ? { ...entry, status, idleDays: 0, doneWeek: status === "done" ? state.season.team.week : undefined } : entry)) };
      const who = nameOf(season, season.me);
      const text = status === "done" ? fill(a.done, { who, key: task.key }) : fill(a.status, { who, key: task.key, status: messages.workspace.status[status] });
      season = logged(season, "status", text, { type: "task", id });
      if (status === "done") {
        // Work that was blocked only by this one can start now, and says so.
        const finished = new Set(season.tasks.filter((entry) => entry.status === "done").map((entry) => entry.id));
        for (const waiting of season.tasks) {
          if (waiting.status !== "blocked" || !waiting.blockedBy.includes(id) || !waiting.blockedBy.every((blocker) => finished.has(blocker))) continue;
          season = { ...season, tasks: season.tasks.map((entry) => (entry.id === waiting.id ? { ...entry, status: "todo" as const, idleDays: 0 } : entry)) };
          season = logged(season, "status", fill(a.ready, { key: waiting.key, blocker: task.key }), { type: "task", id: waiting.id });
        }
      }
      return { season, later: state.later.filter((entry) => entry !== id) };
    }),

  assignTask: (id, memberId) =>
    set((state) => {
      const task = state.season.tasks.find((entry) => entry.id === id);
      if (!task || task.assigneeId === memberId) return state;
      const season = { ...state.season, tasks: state.season.tasks.map((entry) => (entry.id === id ? { ...entry, assigneeId: memberId, idleDays: 0 } : entry)) };
      const who = nameOf(season, season.me);
      const text = memberId ? fill(a.assigned, { who, key: task.key, name: nameOf(season, memberId) }) : fill(a.unassigned, { who, key: task.key });
      return { season: logged(season, "assigned", text, { type: "task", id }) };
    }),

  editTask: (id, patch) =>
    set((state) => ({ season: { ...state.season, tasks: state.season.tasks.map((task) => (task.id === id ? { ...task, ...patch, idleDays: 0 } : task)) } })),

  setTaskDue: (id, dueInDays) =>
    set((state) => {
      const task = state.season.tasks.find((entry) => entry.id === id);
      if (!task || task.dueInDays === dueInDays) return state;
      const season = { ...state.season, tasks: state.season.tasks.map((entry) => (entry.id === id ? { ...entry, dueInDays, idleDays: 0 } : entry)) };
      return { season: logged(season, "due", fill(a.due, { who: nameOf(season, season.me), key: task.key }), { type: "task", id }) };
    }),

  setTaskEstimate: (id, estimateMin) =>
    set((state) => ({ season: { ...state.season, tasks: state.season.tasks.map((task) => (task.id === id ? { ...task, estimateMin } : task)) } })),

  commentOnTask: (id, body) => {
    const text = body.trim();
    if (!text) return;
    set((state) => {
      const task = state.season.tasks.find((entry) => entry.id === id);
      if (!task) return state;
      let season = state.season;
      let threadId = task.threadId;
      if (!threadId) {
        threadId = nextId("ch");
        season = {
          ...season,
          channels: [...season.channels, { id: threadId, name: task.key, kind: "thread", linked: { type: "task", id }, unread: 0 }],
          tasks: season.tasks.map((entry) => (entry.id === id ? { ...entry, threadId } : entry)),
        };
      }
      const message: Message = { id: nextId("msg"), channelId: threadId, authorId: season.me, when: messages.workspace.now, body: text, card: null };
      season = { ...season, messages: [...season.messages, message] };
      return { season: logged(season, "commented", fill(a.commented, { who: nameOf(season, season.me), key: task.key }), { type: "task", id }) };
    });
  },

  nudgeTask: (id) => {
    const season = get().season;
    const task = season.tasks.find((entry) => entry.id === id);
    if (!task) return;
    get().commentOnTask(id, fill(messages.workspace.comment.nudged, { who: nameOf(season, season.me) }));
    set((state) => ({ season: logged(state.season, "nudge", fill(a.nudge, { who: nameOf(state.season, state.season.me), key: task.key }), { type: "task", id }) }));
  },

  addTask: (input) => {
    const season = get().season;
    const task: Task = {
      id: nextId("t"),
      key: nextKey(season),
      title: input.title,
      description: "",
      status: "todo",
      assigneeId: input.assigneeId,
      milestoneId: input.milestoneId,
      estimateMin: input.estimateMin,
      dueInDays: input.dueInDays,
      priority: input.priority ?? 2,
      blockedBy: [],
      idleDays: 0,
      threadId: null,
    };
    set({ season: logged({ ...season, tasks: [task, ...season.tasks] }, "created", fill(a.created, { who: nameOf(season, season.me), what: task.key }), { type: "task", id: task.id }) });
    return task;
  },

  submitCheckin: (input) =>
    set((state) => {
      const checkin: Checkin = { id: nextId("c"), memberId: state.season.me, week: state.season.team.week, ...input };
      const season = { ...state.season, checkins: [checkin, ...state.season.checkins] };
      return { season: logged(season, "checkin", fill(a.checkin, { who: nameOf(season, season.me), week: season.team.week })) };
    }),

  setSponsorStage: (sponsorId, stage) =>
    set((state) => {
      const sponsor = state.season.sponsors.find((entry) => entry.id === sponsorId);
      if (!sponsor || sponsor.stage === stage) return state;
      const season = { ...state.season, sponsors: state.season.sponsors.map((entry) => (entry.id === sponsorId ? { ...entry, stage } : entry)) };
      const text = fill(a.sponsor, { who: nameOf(season, season.me), name: sponsor.name, stage: messages.screens.money.sponsors.stages[stage] });
      return { season: logged(season, "sponsor", text, { type: "sponsor", id: sponsorId }) };
    }),
  toggleObligation: (sponsorId, index) =>
    set((state) => ({
      season: {
        ...state.season,
        sponsors: state.season.sponsors.map((sponsor) => (sponsor.id === sponsorId ? { ...sponsor, obligations: sponsor.obligations.map((obligation, i) => (i === index ? { ...obligation, done: !obligation.done } : obligation)) } : sponsor)),
      },
    })),

  toggleObjective: (id) =>
    set((state) => ({
      season: { ...state.season, marketing: { ...state.season.marketing, objectives: state.season.marketing.objectives.map((objective) => (objective.id === id ? { ...objective, done: !objective.done } : objective)) } },
    })),

  // A week typed in twice replaces itself rather than sitting beside the first copy.
  addChannelWeek: (channelId, week) =>
    set((state) => ({
      season: {
        ...state.season,
        marketing: {
          ...state.season.marketing,
          channels: state.season.marketing.channels.map((channel) =>
            channel.id === channelId ? { ...channel, weeks: [...channel.weeks.filter((entry) => entry.week !== week.week), week].sort((a, b) => a.week - b.week) } : channel,
          ),
        },
      },
    })),

  addPost: (post) =>
    set((state) => ({
      season: { ...state.season, marketing: { ...state.season.marketing, posts: [...state.season.marketing.posts, { ...post, id: `p-${(counter += 1)}` }] } },
    })),

  setPostStatus: (id, status) =>
    set((state) => ({
      season: { ...state.season, marketing: { ...state.season.marketing, posts: state.season.marketing.posts.map((post) => (post.id === id ? { ...post, status } : post)) } },
    })),

  // A new version starts from the last one's numbers, because that is what the next one is measured against.
  addVersion: (input) => {
    const latest = get().season.versions[0];
    const version: Version = {
      id: `v${get().season.versions.length + 1}`,
      name: input.name,
      byId: get().season.me,
      date: messages.workspace.today,
      source: "upload",
      massG: latest?.massG ?? 0,
      dragN: latest?.dragN ?? 0,
      bestS: latest?.bestS ?? 0,
      decision: messages.workspace.quick.draft,
      why: input.notes,
      changelog: input.notes,
      parts: latest?.parts ?? 0,
      bboxMm: latest?.bboxMm ?? { length: 0, width: 0, height: 0 },
      threadId: null,
    };
    set((state) => {
      const season = { ...state.season, versions: [version, ...state.season.versions] };
      return { season: logged(season, "created", fill(a.version, { who: nameOf(season, season.me), name: version.name }), { type: "version", id: version.id }) };
    });
    return version;
  },

  logRun: (input) => {
    const season = get().season;
    const run: TrackRun = { id: nextId("tr"), daysAgo: 0, ...input };
    const version = season.versions.find((entry) => entry.id === input.versionId);
    const versions = season.versions.map((entry) => (entry.id === input.versionId && input.timeS < entry.bestS ? { ...entry, bestS: input.timeS } : entry));
    const text = fill(a.run, { who: nameOf(season, season.me), time: input.timeS.toFixed(3), version: version?.name ?? input.versionId });
    set({ season: logged({ ...season, trackRuns: [run, ...season.trackRuns], versions }, "run", text, { type: "version", id: input.versionId }) });
    return run;
  },

  recordStart: (ms) =>
    set((state) => ({ season: { ...state.season, starts: [{ id: nextId("st"), memberId: state.season.me, ms, daysAgo: 0 }, ...state.season.starts] } })),

  setRaceTarget: (targetS) => set((state) => ({ season: { ...state.season, race: { ...state.season.race, targetS } } })),

  setPartStage: (partId, stage, done = false) =>
    set((state) => {
      const season = state.season;
      const part = season.build.parts.find((entry) => entry.id === partId);
      if (!part || (part.stage === stage && part.done === done)) return state;
      const parts = season.build.parts.map((entry) => (entry.id === partId ? { ...entry, stage, done, idleDays: 0, waiting: done ? null : entry.waiting } : entry));
      const text = fill(done ? a.partDone : a.partMoved, { who: nameOf(season, season.me), part: part.name, stage: messages.build.stages[stage].name });
      return { season: logged({ ...season, build: { ...season.build, parts } }, "build", text, { type: "part", id: partId }) };
    }),

  updatePart: (partId, patch) =>
    set((state) => {
      const season = state.season;
      const parts = season.build.parts.map((entry) => (entry.id === partId ? { ...entry, ...patch, idleDays: 0 } : entry));
      const part = parts.find((entry) => entry.id === partId);
      if (!part) return state;
      let next: Season = { ...season, build: { ...season.build, parts } };
      if ("ownerId" in patch && patch.ownerId) next = logged(next, "assigned", fill(a.partOwner, { who: nameOf(season, season.me), part: part.name, name: nameOf(season, patch.ownerId) }), { type: "part", id: partId });
      return { season: next };
    }),

  addPart: (input) => {
    const season = get().season;
    const part: BuildPart = { id: nextId("bp"), name: input.name, kind: input.kind, count: Math.max(1, input.count), process: input.process, stage: "design", done: false, ownerId: input.ownerId, next: "", waiting: null, stuck: "", massG: null, idleDays: 0 };
    const text = fill(a.partAdded, { who: nameOf(season, season.me), part: part.name });
    set({ season: logged({ ...season, build: { ...season.build, parts: [...season.build.parts, part] } }, "build", text, { type: "part", id: part.id }) });
    return part;
  },

  logWork: (input) => {
    const season = get().season;
    const part = input.partId ? season.build.parts.find((entry) => entry.id === input.partId) : undefined;
    const onward = part && input.moveOn ? nextStage(part) : null;
    // Moving on from the last stage means the part is finished.
    const finishes = Boolean(part && input.moveOn && onward === null);
    const entry: BuildLogEntry = { id: nextId("bl"), memberId: season.me, partId: part?.id ?? null, daysAgo: 0, minutes: input.minutes, text: input.text, moved: onward ?? (finishes ? part!.stage : null) };
    // The note for whoever picks the part up next: the very next step, and anything in the way.
    const handover = { ...(input.next !== undefined ? { next: input.next.trim() } : {}), ...(input.stuck !== undefined ? { stuck: input.stuck.trim() } : {}) };
    const parts = part ? season.build.parts.map((each) => (each.id === part.id ? { ...each, ...handover, stage: onward ?? each.stage, done: each.done || finishes, idleDays: 0, waiting: onward || finishes ? null : each.waiting } : each)) : season.build.parts;
    const text = fill(part ? a.worked : a.workedCar, { who: nameOf(season, season.me), minutes: input.minutes, part: part?.name ?? "", text: input.text });
    // Logging is how a stint is parked, so mine ends here.
    const sessions = season.sessions.filter((session) => session.memberId !== season.me);
    let next = logged({ ...season, build: { ...season.build, parts }, buildLog: [entry, ...season.buildLog], sessions }, "build", text, part ? { type: "part", id: part.id } : null);
    if (input.evidence) {
      const evidence: Evidence = { id: nextId("e"), type: "note", title: input.text, section: "design_engineering", when: messages.workspace.today, byId: season.me, linked: part ? { type: "part", id: part.id } : null };
      next = { ...next, evidence: [evidence, ...next.evidence] };
    }
    set({ season: next });
    return entry;
  },

  startSession: (input) =>
    set((state) => {
      const season = state.season;
      const session = { memberId: season.me, partId: input.partId, goal: input.goal.trim(), startedAt: Date.now() };
      return { season: { ...season, sessions: [...season.sessions.filter((entry) => entry.memberId !== season.me), session] } };
    }),

  endSession: () => set((state) => ({ season: { ...state.season, sessions: state.season.sessions.filter((entry) => entry.memberId !== state.season.me) } })),

  addSponsor: (input) =>
    set((state) => {
      const sponsor: Sponsor = { id: nextId("s"), name: input.name, contact: input.contact, stage: input.stage, amount: input.amount, inKind: "", obligations: [] };
      const season = { ...state.season, sponsors: [...state.season.sponsors, sponsor] };
      return { season: logged(season, "sponsor", fill(a.sponsorAdded, { who: nameOf(season, season.me), name: sponsor.name }), { type: "sponsor", id: sponsor.id }) };
    }),

  inviteTeacher: (email) =>
    set((state) => {
      if (state.season.teacherInvites.some((invite) => invite.email === email)) return state;
      const season = { ...state.season, teacherInvites: [...state.season.teacherInvites, { email, when: messages.workspace.today }] };
      return { season: logged(season, "created", fill(a.teacher, { who: nameOf(season, season.me), email })) };
    }),

  regenerateCode: () => {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const code = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
    set((state) => ({ season: { ...state.season, team: { ...state.season.team, inviteCode: code } } }));
    return code;
  },

  updateProfile: (input) =>
    set((state) => ({
      season: { ...state.season, members: state.season.members.map((member) => (member.id === state.season.me ? { ...member, name: input.name } : member)) },
    })),

  addBlackout: (input) =>
    set((state) => {
      const season = { ...state.season, blackouts: [...state.season.blackouts, { id: nextId("bl"), ...input }] };
      return { season: logged(season, "created", fill(a.blackout, { who: nameOf(season, season.me), reason: input.reason })) };
    }),

  removeBlackout: (id) =>
    set((state) => ({ season: { ...state.season, blackouts: state.season.blackouts.filter((blackout) => blackout.id !== id) } })),

  saveSpecRecord: (versionId, result) =>
    set((state) => {
      const record: SpecRecord = { id: nextId("sr"), versionId, when: messages.workspace.today, ...result };
      const season = { ...state.season, specRecords: [record, ...state.season.specRecords] };
      return { season: logged(season, "spec", fill(a.spec, { who: nameOf(season, season.me), version: versionId }), { type: "version", id: versionId }) };
    }),

  addEvidence: (input) => {
    const evidence: Evidence = { id: nextId("e"), when: messages.workspace.today, byId: get().season.me, ...input };
    set((state) => {
      const season = { ...state.season, evidence: [evidence, ...state.season.evidence] };
      return { season: logged(season, "evidence", fill(a.evidence, { who: nameOf(season, season.me), title: evidence.title }), input.linked) };
    });
    return evidence;
  },

  sendMessage: (channelId, body) => {
    const trimmed = body.trim();
    if (!trimmed) return { kind: "error", text: "" };
    const r = messages.screens.chat.result;
    const post = (text: string, card: Message["card"] = null) => {
      const message: Message = { id: nextId("msg"), channelId, authorId: get().season.me, when: messages.workspace.now, body: text, card };
      set((current) => ({ season: { ...current.season, messages: [...current.season.messages, message] } }));
    };

    const command = parseCommand(trimmed);
    if (!command) {
      post(trimmed);
      return { kind: "sent" };
    }

    const season = get().season;
    const channel = season.channels.find((entry) => entry.id === channelId);
    const linked = channel?.linked ?? null;
    const findTask = (key: string) => season.tasks.find((task) => task.key.toLowerCase() === key.toLowerCase());

    switch (command.name) {
      case "help":
        return { kind: "help" };

      case "checkin":
        return { kind: "ui", action: "checkin" };

      case "task": {
        if (!command.rest) return { kind: "error", text: fill(r.needsText, { name: "/task" }) };
        const linkedTask = linked?.type === "task" ? season.tasks.find((task) => task.id === linked.id) : undefined;
        const milestoneId = linkedTask?.milestoneId ?? season.milestones.find((milestone) => milestone.end >= season.team.week)?.id ?? season.milestones[0]!.id;
        const task = get().addTask({ title: command.rest, milestoneId, assigneeId: null, estimateMin: 30, dueInDays: 7 });
        post(trimmed, { type: "task", id: task.id });
        return { kind: "notice", text: fill(r.taskMade, { key: task.key }) };
      }

      case "decision": {
        if (!command.rest) return { kind: "error", text: fill(r.needsText, { name: "/decision" }) };
        const section = linked?.type === "sponsor" ? "enterprise" : linked?.type === "version" || linked?.type === "run" ? "design_engineering" : "project_management";
        get().addEvidence({ type: "decision", title: command.rest, section, linked });
        post(trimmed, linked);
        return { kind: "notice", text: r.decisionMade };
      }

      case "version": {
        const id = command.rest.toLowerCase();
        const version = season.versions.find((entry) => entry.id.toLowerCase() === id || entry.name.toLowerCase() === id);
        if (!version) return { kind: "error", text: fill(r.noVersion, { id: command.rest || "?" }) };
        post(trimmed, { type: "version", id: version.id });
        return { kind: "notice", text: fill(r.versionLinked, { id: version.id }) };
      }

      case "done": {
        const task = findTask(command.rest);
        if (!task) return { kind: "error", text: fill(r.noTask, { key: command.rest || "?" }) };
        get().completeTask(task.id);
        post(trimmed, { type: "task", id: task.id });
        return { kind: "notice", text: fill(r.taskDone, { key: task.key }) };
      }

      case "due": {
        const [key, ...rest] = command.rest.split(/\s+/);
        const task = findTask(key ?? "");
        if (!task) return { kind: "error", text: fill(r.noTask, { key: key || "?" }) };
        const days = parseWhen(rest.join(" "));
        if (days === null) return { kind: "error", text: r.dueBad };
        get().setTaskDue(task.id, days);
        post(trimmed, { type: "task", id: task.id });
        const when = days === 0 ? messages.workspace.today : days === 1 ? messages.workspace.tomorrow : fill(messages.workspace.days, { days });
        return { kind: "notice", text: fill(r.dueMoved, { key: task.key, when }) };
      }

      case "block": {
        const [key, other] = command.rest.split(/\s+/);
        const task = findTask(key ?? "");
        if (!task) return { kind: "error", text: fill(r.noTask, { key: key || "?" }) };
        const blocker = findTask(other ?? "");
        if (!blocker) return { kind: "error", text: fill(r.noTask, { key: other || "?" }) };
        if (blocker.id === task.id) return { kind: "error", text: r.blockedSelf };
        set((state) => ({
          season: {
            ...state.season,
            tasks: state.season.tasks.map((entry) => (entry.id === task.id ? { ...entry, status: "blocked", blockedBy: [...new Set([...entry.blockedBy, blocker.id])], idleDays: 0 } : entry)),
          },
        }));
        post(trimmed, { type: "task", id: task.id });
        return { kind: "notice", text: fill(r.blocked, { key: task.key, other: blocker.key }) };
      }

      case "who": {
        const task = findTask(command.rest);
        if (!task) return { kind: "error", text: fill(r.noTask, { key: command.rest || "?" }) };
        const owner = season.members.find((member) => member.id === task.assigneeId);
        const when = task.dueInDays === 0 ? messages.workspace.today : task.dueInDays === 1 ? messages.workspace.tomorrow : task.dueInDays < 0 ? `${messages.workspace.overdue} ${fill(messages.workspace.days, { days: -task.dueInDays })}` : fill(messages.workspace.days, { days: task.dueInDays });
        const status = messages.workspace.status[task.status].toLowerCase();
        return { kind: "notice", text: owner ? fill(r.whoOwns, { key: task.key, name: owner.name, status, when }) : fill(r.whoNobody, { key: task.key, status, when }) };
      }

      case "find": {
        const words = command.rest.toLowerCase();
        if (!words) return { kind: "error", text: fill(r.needsText, { name: "/find" }) };
        const hits = season.tasks.filter((task) => `${task.key} ${task.title} ${task.description}`.toLowerCase().includes(words)).slice(0, 6);
        if (hits.length === 0) return { kind: "error", text: fill(r.foundNone, { words: command.rest }) };
        return { kind: "list", title: fill(r.foundTitle, { words: command.rest }), items: hits.map((task) => ({ id: task.id, key: task.key, text: task.title })) };
      }

      case "assign": {
        const [key, ...who] = command.rest.split(/\s+/);
        const task = findTask(key ?? "");
        if (!task) return { kind: "error", text: fill(r.noTask, { key: key || "?" }) };
        const name = who.join(" ");
        const member = season.members.find((entry) => entry.name.toLowerCase() === name.toLowerCase());
        if (!member) return { kind: "error", text: fill(r.noMember, { name: name || "?" }) };
        get().assignTask(task.id, member.id);
        post(trimmed, { type: "task", id: task.id });
        return { kind: "notice", text: fill(r.assigned, { key: task.key, name: member.name }) };
      }

      default:
        return { kind: "error", text: fill(r.unknown, { name: `/${command.name}` }) };
    }
  },

  markRead: (channelId) => set((state) => ({ season: { ...state.season, channels: state.season.channels.map((channel) => (channel.id === channelId ? { ...channel, unread: 0 } : channel)) } })),

  reset: () => set({ season: exampleSeason(), later: [] }),
}));
