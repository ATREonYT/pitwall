"use client";

import { create } from "zustand";
import { exampleSeason } from "@/lib/season/example";
import { mentionsIn } from "@/lib/season/comments";
import { linkShort } from "@/lib/season/links";
import { isObserver } from "@/lib/season/roles";
import { fill, messages } from "@/lib/messages";
import { parseCommand, parseWhen, type CommandResult } from "@/lib/season/commands";
import { buildSetup, gettingStarted, playCopy, schedule, withScheduled, type FitReport, type SetupInput } from "@/lib/season/plan";
import { nextStage } from "@/lib/build/model";
import type { ActivityEntry, AeroResult, Booking, Comment, Identity, JobCover, JudgeQuestion, TeamJob, WheelChange, PitchMeta, Rehearsal, StandItem, TalkPart, BuildLogEntry, BuildPart, BuildProcess, BuildStage, ChannelWeek, Checkin, Deliverable, Evidence, FrictionTest, HandbookPage, Id, LinkRef, MachiningRun, Measurement, Member, Message, PartKind, Post, PostStatus, RaceCar, RuleOverride, Season, SpecRecord, Sponsor, Task, TaskStatus, TrackDay, TrackRun, Version } from "@/lib/season/types";
import { aeroByVersion, frictionFromRolldown } from "@/lib/car/engineering";
import { carName } from "@/lib/car/names";
import { clockLabel, dayLabel } from "@/lib/season/labels";
import { ruleClassOf, rulesetById } from "@/lib/spec/rulesets";
import { chosenRuleset, overridesFor } from "@/lib/spec/team";
import { clock } from "@/lib/pitch/model";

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
  /** Plans the steps named; `early` gives some of them their own day, as the head start does. */
  planPlays: (ids: string[], early?: Readonly<Record<string, number>>) => FitReport;
  /** Marks a step done without a task, leaves it out, or clears the mark. */
  markPlay: (id: string, mark: "done" | "skip" | null) => void;
  /** Sets the season up from the playbook, for a team starting out or part of the way through. */
  setupSeason: (input: SetupInput) => FitReport;
  /** Shows or hides the steps winning teams add. */
  setStretch: (on: boolean) => void;
  completeTask: (id: Id) => void;
  /** `why` is the reason given with the change, kept in the task's history ("waiting for Northgate"). */
  setTaskStatus: (id: Id, status: TaskStatus, why?: string) => void;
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
  /** Races under another rule set, or back to the newest one for the team's class with null. */
  setRuleset: (id: string | null) => void;
  /** Figures typed in from the team's own copy of the rules, over the chosen set's, by rule key; null puts the set's back. */
  setRuleOverrides: (changes: Record<string, RuleOverride | null>) => void;
  /** Records that someone checked the chosen set's values against the team's own copy of the rules. */
  confirmRules: (document: string) => void;
  /** A scrutineering record: who checked, which car (or the CAD figures) and every rule as measured. */
  saveSpecRecord: (versionId: Id, result: { passed: number; total: number; penalty: number; carId?: Id | null; rules?: SpecRecord["rules"]; rulesetId?: string; score?: number }) => void;
  addVersion: (input: { name: string; notes: string }) => Version;
  /** A run off the timing gate. A faster run becomes its version's best time. */
  logRun: (input: { versionId: Id; timeS: number; reactionS: number | null; starterId: Id | null; note: string; sessionId?: Id | null; lane?: string; carId?: Id | null; cartridgeG?: number | null }) => TrackRun;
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
  /** Says what a part is stuck on, so a teammate sees it and can help; an empty note clears it. */
  flagStuck: (partId: Id, note: string) => void;

  // ---- comments on the work ----
  /** A comment on a task, a part, a version or a run, or a reply in one of its threads; null for an empty one. */
  addComment: (input: { on: LinkRef; body: string; replyTo?: Id | null; pin?: Comment["pin"] }) => Comment | null;
  /** Marks a thread done, or opens it again. */
  resolveThread: (id: Id, resolved: boolean) => void;
  /** Takes a comment away; the first comment of a thread takes its replies with it. */
  deleteComment: (id: Id) => void;
  /** Turns a comment into a task, and says so in the thread. */
  commentToTask: (id: Id, input: { title: string; assigneeId: Id | null; dueInDays: number }) => Task | null;
  addSponsor: (input: { name: string; contact: string; stage: Sponsor["stage"]; amount: number; inKind?: string; inKindValue?: number | null }) => void;
  updateSponsor: (id: Id, patch: Partial<Pick<Sponsor, "name" | "contact" | "amount" | "inKind" | "inKindValue">>) => void;
  inviteTeacher: (email: string) => void;
  regenerateCode: () => string;
  /** The code the server issued, shown at once rather than after the next sync. */
  setInviteCode: (code: string) => void;
  setMemberRole: (memberId: Id, role: Member["role"]) => void;
  removeMember: (memberId: Id) => void;
  updateProfile: (input: { name: string }) => void;
  addBlackout: (input: { from: string; to: string; reason: string }) => void;
  removeBlackout: (id: Id) => void;
  toggleObjective: (id: Id) => void;
  addChannelWeek: (channelId: Id, week: ChannelWeek) => void;
  addPost: (post: Omit<Post, "id">) => void;
  setPostStatus: (id: Id, status: PostStatus) => void;
  /** A posted post's figures, from the channel's insights. */
  setPostFigures: (id: Id, figures: Pick<Post, "reach" | "interactions" | "nonFollowerPct">) => void;
  addEvidence: (input: { type: Evidence["type"]; title: string; section: Evidence["section"]; linked: LinkRef | null; /** The checklist criterion it counts towards. */ tag?: string; image?: string }) => Evidence;
  /** Sends a message, or runs the slash command it starts with. */
  sendMessage: (channelId: Id, body: string) => CommandResult;
  markRead: (channelId: Id) => void;

  // ---- engineering ----
  /** A version's figures once they are measured: its mass, drag, decision and notes. */
  updateVersion: (id: Id, patch: Partial<Pick<Version, "name" | "massG" | "dragN" | "decision" | "why" | "changelog">>) => void;
  /** A drag figure for a version; the version's drag becomes the middle of its figures. Can go to the portfolio. */
  logAero: (input: Omit<AeroResult, "id" | "byId" | "at">, evidence: boolean) => AeroResult;
  addTrackDay: (input: Omit<TrackDay, "id" | "at">) => TrackDay;
  /** Runs off a timing file, all at once. */
  importRuns: (rows: { versionId: Id; timeS: number; reactionS: number | null; note: string; sessionId: Id | null; lane: string; carId: Id | null; cartridgeG?: number | null }[]) => number;
  editRun: (id: Id, patch: Partial<Pick<TrackRun, "timeS" | "reactionS" | "note" | "lane" | "carId" | "sessionId" | "versionId" | "cartridgeG">>) => void;
  deleteRun: (id: Id) => void;
  logFrictionTest: (input: Omit<FrictionTest, "id" | "byId" | "at">) => FrictionTest;
  addMeasurement: (input: Omit<Measurement, "id" | "byId" | "at">) => Measurement;
  /** Weighs a part: its mass, and a line in its weighing history at the stage it is at. */
  weighPart: (partId: Id, grams: number) => void;
  addCar: (input: Omit<RaceCar, "id">) => RaceCar;
  updateCar: (id: Id, patch: Partial<Omit<RaceCar, "id">>) => void;
  addDeliverable: (input: Omit<Deliverable, "id" | "checkedById" | "status">) => Deliverable;
  setDeliverable: (id: Id, patch: Partial<Pick<Deliverable, "status" | "ownerId" | "checkedById" | "title">>) => void;
  addHandbookPage: (input: { title: string; body: string; linked: LinkRef | null }) => HandbookPage;
  /** A run on a machine; a failed run with a fix, or any run with a lesson, files a handbook page by itself. */
  logMachiningRun: (input: Omit<MachiningRun, "id" | "date">) => MachiningRun;
  addBooking: (input: Omit<Booking, "id">) => Booking;
  removeBooking: (id: Id) => void;
  togglePreEvent: (key: string) => void;
  setDesignTargets: (targets: { massG: number | null; dragN: number | null }) => void;
  /** Money spent: onto its budget line, and to the enterprise evidence as a receipt. */
  addReceipt: (input: { what: string; amount: number; category: string }) => void;
  /** The talk's outline: a part added, changed, moved or taken out, or the usual outline to start from. */
  addTalkPart: (input: Omit<TalkPart, "id">) => TalkPart;
  updateTalkPart: (id: Id, patch: Partial<Omit<TalkPart, "id">>) => void;
  removeTalkPart: (id: Id) => void;
  moveTalkPart: (id: Id, by: -1 | 1) => void;
  addTalkTemplate: () => number;
  /** A timed run-through, with who watched and what they said. */
  saveRehearsal: (input: Omit<Rehearsal, "id" | "at" | "byId">) => Rehearsal;
  addQuestion: (input: Omit<JudgeQuestion, "id" | "practisedAt">) => JudgeQuestion;
  updateQuestion: (id: Id, patch: Partial<Omit<JudgeQuestion, "id">>) => void;
  removeQuestion: (id: Id) => void;
  /** Its owner answered it out loud just now. */
  practiseQuestion: (id: Id) => void;
  addQuestionTemplate: () => number;
  addStandItem: (input: Omit<StandItem, "id">) => StandItem;
  updateStandItem: (id: Id, patch: Partial<Omit<StandItem, "id">>) => void;
  removeStandItem: (id: Id) => void;
  addPackingItem: (label: string) => void;
  togglePacked: (id: Id) => void;
  addPackingTemplate: () => number;
  setPitch: (patch: Partial<PitchMeta>) => void;
  setIdentity: (patch: Partial<Identity>) => void;
  /** A timed wheel change by whoever is signed in. */
  logWheelChange: (seconds: number) => void;
  /** Who holds one of the five jobs, or who backs it up. */
  setJobCover: (job: TeamJob, patch: Partial<Pick<JobCover, "holderId" | "backupId">>) => void;
  /** A portfolio's page limit from the team's own rules; null goes back to the rule set's. */
  setPortfolioPages: (key: string, pages: number | null) => void;
  reset: () => void;
}

/**
 * A new record's id. Random rather than counted, because several people add records to the same
 * team at once and a counter in each browser would hand out the same ids.
 */
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 8)}`;

const a = messages.workspace.activity;

/** One trail entry, newest first. Every action that changes something the team can see writes one. */
/**
 * The milestone a new task goes under. A team that has not planned its season yet has none, and a
 * task added before then goes under one that says so, rather than the task having nowhere to live.
 */
function withMilestone(season: Season, wanted: Id): { season: Season; milestoneId: Id } {
  if (season.milestones.some((milestone) => milestone.id === wanted)) return { season, milestoneId: wanted };
  const current = season.milestones.find((milestone) => milestone.start <= season.team.week && season.team.week <= milestone.end) ?? season.milestones[0];
  if (current) return { season, milestoneId: current.id };
  const start = gettingStarted(season, season.team.week, season.team.week + 1);
  return { season: { ...season, milestones: [start] }, milestoneId: start.id };
}

function logged(season: Season, kind: ActivityEntry["kind"], text: string, link: LinkRef | null = null, why?: string): Season {
  const reason = why?.trim();
  const entry: ActivityEntry = { id: nextId("a"), byId: season.me, when: clockLabel(), at: Date.now(), kind, text, link, ...(reason ? { why: reason.length > 280 ? `${reason.slice(0, 279)}…` : reason } : {}) };
  // Enough for every object's own history to reach back through a season's busy weeks.
  return { ...season, activity: [entry, ...season.activity].slice(0, 400) };
}

const nameOf = (season: Season, id: Id | null) => season.members.find((member) => member.id === id)?.name ?? "";
/** What a version's history names when it changes, in the order the form shows them. */
const VERSION_FIELDS = ["name", "massG", "dragN", "decision", "why", "changelog"] as const;

function nextKey(season: Season): string {
  const max = season.tasks.reduce((best, task) => Math.max(best, Number(task.key.split("-")[1] ?? 0)), 0);
  return `${season.team.prefix}-${max + 1}`;
}

/** Each version's best time again from its runs, after a run is edited or taken out; a recorded best with no runs stays. */
function rebest(versions: Version[], runs: TrackRun[]): Version[] {
  return versions.map((version) => {
    const times = runs.filter((run) => run.versionId === version.id).map((run) => run.timeS);
    return times.length ? { ...version, bestS: Math.min(...times) } : version;
  });
}

export const useSeason = create<SeasonState>((set, get) => ({
  season: exampleSeason(),
  later: [],

  putOff: (id) => set((state) => ({ later: [...state.later.filter((entry) => entry !== id), id] })),

  planPlays: (ids, early) => {
    const season = get().season;
    const planned = schedule(season, ids, early);
    const { tasks, report } = planned;
    if (tasks.length === 0) return report;
    const who = nameOf(season, season.me);
    const text = tasks.length === 1 ? fill(a.plannedOne, { who, title: tasks[0]!.title }) : fill(a.planned, { who, count: tasks.length });
    const next = { ...season, tasks: [...season.tasks, ...tasks], milestones: withScheduled(season.milestones, planned) };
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
    const { season: planned, report } = buildSetup(get().season, input);
    // A set chosen for another class stops applying when the class changes: the new class's newest takes over.
    const pinned = rulesetById(planned.rules.rulesetId);
    const season = pinned && pinned.ruleClass !== ruleClassOf(planned.team.className) ? { ...planned, rules: { ...planned.rules, rulesetId: null } } : planned;
    set({ later: [], season: logged(season, "created", fill(a.setup, { who: nameOf(season, season.me), count: report.count })) });
    return report;
  },

  completeTask: (id) => get().setTaskStatus(id, "done"),

  setTaskStatus: (id, status, why) =>
    set((state) => {
      const task = state.season.tasks.find((entry) => entry.id === id);
      if (!task || task.status === status) return state;
      let season = { ...state.season, tasks: state.season.tasks.map((entry) => (entry.id === id ? { ...entry, status, idleDays: 0, doneWeek: status === "done" ? state.season.team.week : undefined } : entry)) };
      const who = nameOf(season, season.me);
      const text = status === "done" ? fill(a.done, { who, key: task.key }) : fill(a.status, { who, key: task.key, status: messages.workspace.status[status] });
      season = logged(season, "status", text, { type: "task", id }, why);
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
      const text = !memberId ? fill(a.unassigned, { who, key: task.key }) : memberId === season.me ? fill(a.took, { who, key: task.key }) : fill(a.assigned, { who, key: task.key, name: nameOf(season, memberId) });
      return { season: logged(season, "assigned", text, { type: "task", id }) };
    }),

  editTask: (id, patch) =>
    set((state) => {
      const task = state.season.tasks.find((entry) => entry.id === id);
      if (!task) return state;
      let season: Season = { ...state.season, tasks: state.season.tasks.map((entry) => (entry.id === id ? { ...entry, ...patch, idleDays: 0 } : entry)) };
      const who = nameOf(season, season.me);
      if (patch.title !== undefined && patch.title !== task.title) season = logged(season, "status", fill(a.renamed, { who, key: task.key, title: patch.title }), { type: "task", id });
      if (patch.description !== undefined && patch.description !== task.description) season = logged(season, "status", fill(a.described, { who, key: task.key }), { type: "task", id });
      return { season };
    }),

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
      const message: Message = { id: nextId("msg"), channelId: threadId, authorId: season.me, when: clockLabel(), at: Date.now(), body: text, card: null };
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
    const { season, milestoneId } = withMilestone(get().season, input.milestoneId);
    const task: Task = {
      id: nextId("t"),
      key: nextKey(season),
      title: input.title,
      description: "",
      status: "todo",
      assigneeId: input.assigneeId,
      milestoneId,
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
      season: { ...state.season, marketing: { ...state.season.marketing, posts: [...state.season.marketing.posts, { ...post, id: nextId("p") }] } },
    })),

  setPostStatus: (id, status) =>
    set((state) => ({
      season: { ...state.season, marketing: { ...state.season.marketing, posts: state.season.marketing.posts.map((post) => (post.id === id ? { ...post, status } : post)) } },
    })),

  setPostFigures: (id, figures) =>
    set((state) => ({
      season: { ...state.season, marketing: { ...state.season.marketing, posts: state.season.marketing.posts.map((post) => (post.id === id ? { ...post, ...figures } : post)) } },
    })),

  // A new version starts from the last one's numbers, because that is what the next one is measured against.
  addVersion: (input) => {
    const latest = get().season.versions[0];
    const version: Version = {
      // Versions keep the number a team talks about: one more than the highest so far.
      id: `v${get().season.versions.reduce((most, entry) => Math.max(most, Number(entry.id.replace(/\D/g, "")) || 0), 0) + 1}`,
      name: input.name,
      byId: get().season.me,
      date: dayLabel(),
      source: "upload",
      massG: latest?.massG ?? 0,
      dragN: latest?.dragN ?? 0,
      // A new version has not run yet: 0 is "no best time", never the last version's.
      bestS: 0,
      decision: messages.workspace.quick.draft,
      why: input.notes,
      changelog: input.notes,
      parts: latest?.parts ?? 0,
      bboxMm: latest?.bboxMm ?? { length: 0, width: 0, height: 0 },
      threadId: null,
    };
    set((state) => {
      // A team's first version is the car it builds until it picks another.
      const build = state.season.build.versionId ? state.season.build : { ...state.season.build, versionId: version.id };
      const season = { ...state.season, versions: [version, ...state.season.versions], build };
      return { season: logged(season, "created", fill(a.version, { who: nameOf(season, season.me), name: version.name }), { type: "version", id: version.id }, version.why) };
    });
    return version;
  },

  logRun: (input) => {
    const season = get().season;
    const run: TrackRun = { id: nextId("tr"), daysAgo: 0, ...input };
    const version = season.versions.find((entry) => entry.id === input.versionId);
    const versions = season.versions.map((entry) => (entry.id === input.versionId && (!(entry.bestS > 0) || input.timeS < entry.bestS) ? { ...entry, bestS: input.timeS } : entry));
    const text = fill(a.run, { who: nameOf(season, season.me), time: input.timeS.toFixed(3), version: version?.name ?? input.versionId });
    set({ season: logged({ ...season, trackRuns: [run, ...season.trackRuns], versions }, "run", text, { type: "version", id: input.versionId }, input.note) });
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
    // Parked with a next step, the stint is the handover the next person on the part reads first.
    const parked = input.next !== undefined && input.next.trim() !== "" ? { handover: { byId: season.me, at: Date.now(), minutes: input.minutes, did: input.text } } : {};
    const parts = part ? season.build.parts.map((each) => (each.id === part.id ? { ...each, ...handover, ...parked, stage: onward ?? each.stage, done: each.done || finishes, idleDays: 0, waiting: onward || finishes ? null : each.waiting } : each)) : season.build.parts;
    const text = part && "handover" in parked ? fill(a.parked, { who: nameOf(season, season.me), minutes: input.minutes, part: part.name, text: input.text, next: input.next!.trim() }) : fill(part ? a.worked : a.workedCar, { who: nameOf(season, season.me), minutes: input.minutes, part: part?.name ?? "", text: input.text });
    // Logging is how a stint is parked, so mine ends here.
    const sessions = season.sessions.filter((session) => session.memberId !== season.me);
    let next = logged({ ...season, build: { ...season.build, parts }, buildLog: [entry, ...season.buildLog], sessions }, "build", text, part ? { type: "part", id: part.id } : null);
    if (input.evidence) {
      const evidence: Evidence = { id: nextId("e"), type: "note", title: input.text, section: "design_engineering", when: dayLabel(), byId: season.me, linked: part ? { type: "part", id: part.id } : null };
      next = { ...next, evidence: [evidence, ...next.evidence] };
    }
    set({ season: next });
    return entry;
  },

  startSession: (input) =>
    set((state) => {
      const season = state.season;
      const session = { memberId: season.me, partId: input.partId, versionId: season.versions[0]?.id ?? null, goal: input.goal.trim(), startedAt: Date.now() };
      // Picking a part up is reading its handover: it has done its job.
      const parts = input.partId ? season.build.parts.map((part) => (part.id === input.partId && part.handover && part.handover.byId !== season.me ? { ...part, handover: null } : part)) : season.build.parts;
      return { season: { ...season, build: { ...season.build, parts }, sessions: [...season.sessions.filter((entry) => entry.memberId !== season.me), session] } };
    }),

  endSession: () => set((state) => ({ season: { ...state.season, sessions: state.season.sessions.filter((entry) => entry.memberId !== state.season.me) } })),

  flagStuck: (partId, note) =>
    set((state) => {
      const season = state.season;
      const part = season.build.parts.find((entry) => entry.id === partId);
      if (!part) return state;
      const parts = season.build.parts.map((entry) => (entry.id === partId ? { ...entry, stuck: note.trim(), idleDays: 0 } : entry));
      const next: Season = { ...season, build: { ...season.build, parts } };
      if (!note.trim()) return { season: next };
      return { season: logged(next, "build", fill(a.stuck, { who: nameOf(season, season.me), part: part.name, note: note.trim() }), { type: "part", id: partId }) };
    }),

  addComment: (input) => {
    const season = get().season;
    const body = input.body.trim();
    if (!body) return null;
    const comment: Comment = { id: nextId("cm"), on: input.on, pin: input.pin ?? null, replyTo: input.replyTo ?? null, authorId: season.me, body, mentions: mentionsIn(body, season.members).filter((id) => id !== season.me), at: Date.now() };
    let next: Season = { ...season, comments: [...season.comments, comment] };
    // A teacher or mentor writes comments and nothing else, so their comment has no line in the trail.
    const me = season.members.find((member) => member.id === season.me);
    if (!isObserver(me?.role)) next = logged(next, "comment", fill(a.comment, { who: nameOf(season, season.me), what: linkShort(season, input.on), text: body.length > 80 ? `${body.slice(0, 79)}…` : body }), input.on);
    set({ season: next });
    return comment;
  },

  resolveThread: (id, resolved) =>
    set((state) => ({
      season: { ...state.season, comments: state.season.comments.map((comment) => (comment.id === id ? { ...comment, resolved: resolved ? { byId: state.season.me, at: Date.now() } : null } : comment)) },
    })),

  deleteComment: (id) =>
    set((state) => ({ season: { ...state.season, comments: state.season.comments.filter((comment) => comment.id !== id && comment.replyTo !== id) } })),

  commentToTask: (id, input) => {
    const season = get().season;
    const comment = season.comments.find((entry) => entry.id === id);
    if (!comment || !input.title.trim()) return null;
    // The milestone the work is in now: the first open one, which is where a new task belongs.
    const milestone = season.milestones.find((entry) => entry.end >= season.team.week && !entry.point) ?? season.milestones[0];
    const task = get().addTask({ title: input.title.trim(), milestoneId: milestone?.id ?? "", assigneeId: input.assigneeId, estimateMin: 30, dueInDays: input.dueInDays });
    set((state) => {
      const tasks = state.season.tasks.map((entry) => (entry.id === task.id ? { ...entry, description: comment.body } : entry));
      const comments = state.season.comments.map((entry) => (entry.id === id ? { ...entry, taskId: task.id } : entry));
      // One line for it in the history, the one that says where it came from, in place of "added".
      const activity = state.season.activity.filter((entry) => !(entry.kind === "created" && entry.link?.type === "task" && entry.link.id === task.id));
      const next = logged({ ...state.season, tasks, comments, activity }, "created", fill(a.commentTask, { who: nameOf(state.season, state.season.me), key: task.key, what: linkShort(state.season, comment.on) }), { type: "task", id: task.id }, comment.body);
      return { season: next };
    });
    return get().season.tasks.find((entry) => entry.id === task.id) ?? task;
  },

  addSponsor: (input) =>
    set((state) => {
      const sponsor: Sponsor = { id: nextId("s"), name: input.name, contact: input.contact, stage: input.stage, amount: input.amount, inKind: input.inKind ?? "", inKindValue: input.inKindValue ?? null, obligations: [] };
      const season = { ...state.season, sponsors: [...state.season.sponsors, sponsor] };
      return { season: logged(season, "sponsor", fill(a.sponsorAdded, { who: nameOf(season, season.me), name: sponsor.name }), { type: "sponsor", id: sponsor.id }) };
    }),

  updateSponsor: (id, patch) => set((state) => ({ season: { ...state.season, sponsors: state.season.sponsors.map((sponsor) => (sponsor.id === id ? { ...sponsor, ...patch } : sponsor)) } })),

  inviteTeacher: (email) =>
    set((state) => {
      if (state.season.teacherInvites.some((invite) => invite.email === email)) return state;
      const season = { ...state.season, teacherInvites: [...state.season.teacherInvites, { email, when: dayLabel() }] };
      return { season: logged(season, "created", fill(a.teacher, { who: nameOf(season, season.me), email })) };
    }),

  setInviteCode: (code) => set((state) => ({ season: { ...state.season, team: { ...state.season.team, inviteCode: code } } })),

  setMemberRole: (memberId, role) => set((state) => ({ season: { ...state.season, members: state.season.members.map((member) => (member.id === memberId ? { ...member, role } : member)) } })),

  removeMember: (memberId) =>
    set((state) => ({
      season: {
        ...state.season,
        members: state.season.members.filter((member) => member.id !== memberId),
        // Their work stays in the record; what they were down to do goes back to nobody.
        tasks: state.season.tasks.map((task) => (task.assigneeId === memberId && task.status !== "done" ? { ...task, assigneeId: null } : task)),
        build: { ...state.season.build, parts: state.season.build.parts.map((part) => (part.ownerId === memberId && !part.done ? { ...part, ownerId: null } : part)) },
        sessions: state.season.sessions.filter((session) => session.memberId !== memberId),
      },
    })),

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

  setRuleset: (id) =>
    set((state) => {
      const rules = { ...state.season.rules, rulesetId: id && rulesetById(id) ? id : null };
      const season = { ...state.season, rules };
      return { season: logged(season, "spec", fill(a.rulesChosen, { who: nameOf(season, season.me), set: chosenRuleset(rules, season.team.className).name })) };
    }),

  setRuleOverrides: (changes) =>
    set((state) => {
      const current = state.season.rules;
      const chosen = chosenRuleset(current, state.season.team.className);
      const own = { ...overridesFor(current, chosen.id) };
      const touched = chosen.rules.filter((rule) => rule.key in changes);
      if (touched.length === 0) return state;
      for (const rule of touched) {
        const override = changes[rule.key];
        if (override && Object.keys(override).length > 0) own[rule.key] = override;
        else delete own[rule.key];
      }
      // A changed figure has not been checked against the copy yet, whoever checked the old one.
      const confirmed = current.confirmed?.rulesetId === chosen.id ? null : current.confirmed;
      const season = { ...state.season, rules: { ...current, overrides: { ...current.overrides, [chosen.id]: own }, confirmed } };
      const what = touched.length === 1 ? touched[0]!.label.toLowerCase() : fill(messages.screens.car.spec.rules.figures, { count: touched.length });
      return { season: logged(season, "spec", fill(a.rulesFigure, { who: nameOf(season, season.me), rule: what, set: chosen.name })) };
    }),

  confirmRules: (document) =>
    set((state) => {
      const chosen = chosenRuleset(state.season.rules, state.season.team.className);
      const confirmed = { rulesetId: chosen.id, byId: state.season.me, at: Date.now(), document: document.trim() };
      const season = { ...state.season, rules: { ...state.season.rules, confirmed } };
      return { season: logged(season, "spec", fill(a.rulesConfirmed, { who: nameOf(season, season.me), set: chosen.name, document: confirmed.document })) };
    }),

  saveSpecRecord: (versionId, result) =>
    set((state) => {
      const record: SpecRecord = { id: nextId("sr"), versionId, when: dayLabel(), checkedById: state.season.me, at: Date.now(), ...result };
      const season = { ...state.season, specRecords: [record, ...state.season.specRecords] };
      return { season: logged(season, "spec", fill(a.spec, { who: nameOf(season, season.me), version: versionId }), { type: "version", id: versionId }) };
    }),

  addEvidence: ({ tag, ...input }) => {
    const evidence: Evidence = { id: nextId("e"), when: dayLabel(), byId: get().season.me, ...input };
    set((state) => {
      // The tag is what the checklist reads, so evidence filed without one never counted.
      const evidenceTags = tag ? { ...state.season.evidenceTags, [evidence.id]: tag } : state.season.evidenceTags;
      const season = { ...state.season, evidence: [evidence, ...state.season.evidence], evidenceTags };
      return { season: logged(season, "evidence", fill(a.evidence, { who: nameOf(season, season.me), title: evidence.title }), input.linked) };
    });
    return evidence;
  },

  sendMessage: (channelId, body) => {
    const trimmed = body.trim();
    if (!trimmed) return { kind: "error", text: "" };
    const r = messages.screens.chat.result;
    const post = (text: string, card: Message["card"] = null) => {
      const message: Message = { id: nextId("msg"), channelId, authorId: get().season.me, when: clockLabel(), at: Date.now(), body: text, card };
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
        const milestoneId = linkedTask?.milestoneId ?? season.milestones.find((milestone) => milestone.end >= season.team.week)?.id ?? season.milestones[0]?.id ?? "";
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

  updateVersion: (id, patch) =>
    set((state) => {
      const version = state.season.versions.find((entry) => entry.id === id);
      if (!version) return state;
      const changed = VERSION_FIELDS.filter((key) => key in patch && patch[key] !== version[key]);
      if (changed.length === 0) return state;
      const season = { ...state.season, versions: state.season.versions.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)) };
      const fields = new Intl.ListFormat("en-GB", { type: "conjunction" }).format(changed.map((key) => a.fields[key]));
      // The reason, when it is what changed or when the decision it explains did.
      const why = changed.includes("why") || changed.includes("decision") ? (patch.why ?? version.why) : undefined;
      return { season: logged(season, "status", fill(a.versionChanged, { who: nameOf(season, season.me), fields, version: patch.name ?? version.name }), { type: "version", id }, why) };
    }),

  logAero: (input, evidence) => {
    const result: AeroResult = { id: nextId("ae"), byId: get().season.me, at: Date.now(), ...input };
    set((state) => {
      const aero = [result, ...state.season.aero];
      // The version's drag is the middle of its figures, so one odd run cannot swing the race model.
      const middle = aeroByVersion(aero).get(input.versionId)?.dragN;
      const versions = state.season.versions.map((entry) => (entry.id === input.versionId && middle ? { ...entry, dragN: middle } : entry));
      const version = versions.find((entry) => entry.id === input.versionId);
      const season = { ...state.season, aero, versions };
      const text = fill(a.aero, { who: nameOf(season, season.me), drag: input.dragN.toFixed(3), version: version?.name ?? input.versionId, method: messages.car.aero.methods[input.method] });
      return { season: logged(season, "test", text, { type: "version", id: input.versionId }) };
    });
    if (evidence) get().addEvidence({ type: "note", title: fill(messages.car.aero.evidence, { drag: input.dragN.toFixed(3), version: input.versionId, method: messages.car.aero.methods[input.method] }), section: "design_engineering", linked: { type: "version", id: input.versionId }, tag: "cfd" });
    return result;
  },

  addTrackDay: (input) => {
    const day: TrackDay = { id: nextId("td"), at: Date.now(), ...input };
    set((state) => {
      const season = { ...state.season, trackDays: [day, ...state.season.trackDays] };
      return { season: logged(season, "test", fill(a.trackDay, { who: nameOf(season, season.me), venue: day.venue })) };
    });
    return day;
  },

  importRuns: (rows) => {
    if (rows.length === 0) return 0;
    set((state) => {
      const runs: TrackRun[] = rows.map((row) => ({ id: nextId("tr"), daysAgo: 0, starterId: null, ...row }));
      const versions = state.season.versions.map((entry) => {
        const times = runs.filter((run) => run.versionId === entry.id).map((run) => run.timeS);
        if (times.length === 0) return entry;
        const best = Math.min(...times);
        return !(entry.bestS > 0) || best < entry.bestS ? { ...entry, bestS: best } : entry;
      });
      const version = versions.find((entry) => entry.id === rows[0]!.versionId);
      const season = { ...state.season, trackRuns: [...runs, ...state.season.trackRuns], versions };
      return { season: logged(season, "run", fill(a.imported, { who: nameOf(season, season.me), count: runs.length, version: version?.name ?? rows[0]!.versionId })) };
    });
    return rows.length;
  },

  editRun: (id, patch) =>
    set((state) => {
      const trackRuns = state.season.trackRuns.map((run) => (run.id === id ? { ...run, ...patch } : run));
      return { season: { ...state.season, trackRuns, versions: rebest(state.season.versions, trackRuns) } };
    }),

  deleteRun: (id) =>
    set((state) => {
      const trackRuns = state.season.trackRuns.filter((run) => run.id !== id);
      return { season: { ...state.season, trackRuns, versions: rebest(state.season.versions, trackRuns) } };
    }),

  logFrictionTest: (input) => {
    const test: FrictionTest = { id: nextId("ft"), byId: get().season.me, at: Date.now(), ...input };
    set((state) => {
      const season = { ...state.season, frictionTests: [test, ...state.season.frictionTests] };
      const who = nameOf(season, season.me);
      const version = season.versions.find((entry) => entry.id === test.versionId)?.name ?? "";
      const value = frictionFromRolldown(test);
      const text = test.kind === "rolldown" ? fill(a.rolldown, { who, version, value: value === null ? "?" : value.toFixed(3) }) : fill(a.spin, { who, wheel: test.wheel.toLowerCase(), seconds: (test.seconds ?? 0).toFixed(1) });
      return { season: logged(season, "test", text, test.versionId ? { type: "version", id: test.versionId } : null) };
    });
    return test;
  },

  addMeasurement: (input) => {
    const entry: Measurement = { id: nextId("ms"), byId: get().season.me, at: Date.now(), ...input };
    set((state) => {
      const season = { ...state.season, measurements: [entry, ...state.season.measurements] };
      const label = season.cars.find((item) => item.id === entry.carId)?.label;
      const car = label ? carName(label) : messages.car.measure.noCar;
      const text = fill(a.measured, { who: nameOf(season, season.me), label: entry.label.toLowerCase(), car, value: `${entry.measured} ${entry.unit}` });
      return { season: logged(season, "test", text) };
    });
    return entry;
  },

  weighPart: (partId, grams) =>
    set((state) => {
      const part = state.season.build.parts.find((entry) => entry.id === partId);
      if (!part) return state;
      const weighing = { grams, stage: part.stage, at: Date.now(), byId: state.season.me };
      const parts = state.season.build.parts.map((entry) => (entry.id === partId ? { ...entry, massG: grams, weighings: [weighing, ...(entry.weighings ?? [])], idleDays: 0 } : entry));
      const season = { ...state.season, build: { ...state.season.build, parts } };
      return { season: logged(season, "build", fill(a.weighed, { who: nameOf(season, season.me), part: part.name, grams: grams.toFixed(2) }), { type: "part", id: partId }) };
    }),

  addCar: (input) => {
    const car: RaceCar = { id: nextId("car"), ...input };
    set((state) => {
      const season = { ...state.season, cars: [...state.season.cars, car] };
      return { season: logged(season, "created", fill(a.carAdded, { who: nameOf(season, season.me), car: carName(car.label) })) };
    });
    return car;
  },

  updateCar: (id, patch) => set((state) => ({ season: { ...state.season, cars: state.season.cars.map((car) => (car.id === id ? { ...car, ...patch } : car)) } })),

  addDeliverable: (input) => {
    const item: Deliverable = { id: nextId("dl"), status: "todo", checkedById: null, ...input };
    set((state) => ({ season: { ...state.season, deliverables: [...state.season.deliverables, item] } }));
    return item;
  },

  setDeliverable: (id, patch) =>
    set((state) => {
      const item = state.season.deliverables.find((entry) => entry.id === id);
      if (!item) return state;
      const season = { ...state.season, deliverables: state.season.deliverables.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)) };
      if (!patch.status || patch.status === item.status) return { season };
      return { season: logged(season, "status", fill(a.deliverable, { who: nameOf(season, season.me), title: item.title, status: messages.car.deliverables.statuses[patch.status].toLowerCase() })) };
    }),

  addHandbookPage: (input) => {
    const page: HandbookPage = { id: nextId("hb"), auto: false, byId: get().season.me, at: Date.now(), ...input };
    set((state) => {
      const season = { ...state.season, handbook: [page, ...state.season.handbook] };
      return { season: logged(season, "evidence", fill(a.handbook, { who: nameOf(season, season.me), title: page.title }), page.linked) };
    });
    // Lessons learned is a criterion of the management portfolio: a written lesson counts towards it.
    get().addEvidence({ type: "note", title: page.title, section: "project_management", linked: page.linked, tag: "lessons" });
    return page;
  },

  logMachiningRun: (input) => {
    const run: MachiningRun = { id: nextId("mr"), date: dayLabel(), ...input };
    set((state) => {
      const version = state.season.versions.find((entry) => entry.id === input.versionId);
      // A failure and its fix are the most useful thing a workshop learns; they file themselves.
      const lesson: HandbookPage | null =
        input.result === "failed" && (input.error || input.fix)
          ? { id: nextId("hb"), title: fill(messages.screens.car.workshop.lessonTitle, { machine: input.machine, toolpath: input.toolpath }), body: [input.error, input.fix ? fill(messages.screens.car.workshop.lessonFix, { fix: input.fix }) : ""].filter(Boolean).join(" "), auto: true, linked: { type: "version", id: input.versionId }, byId: state.season.me, at: Date.now() }
          : null;
      const season = { ...state.season, runs: [run, ...state.season.runs], handbook: lesson ? [lesson, ...state.season.handbook] : state.season.handbook };
      const text = fill(a.machined, { who: nameOf(season, season.me), version: version?.name ?? input.versionId, result: messages.screens.car.workshop.results[input.result] });
      return { season: logged(season, "build", text, { type: "version", id: input.versionId }) };
    });
    get().addEvidence({ type: "note", title: fill(messages.screens.car.workshop.evidence, { machine: input.machine, toolpath: input.toolpath, result: messages.screens.car.workshop.results[input.result] }), section: "design_engineering", linked: { type: "version", id: input.versionId }, tag: "manufacturing" });
    return run;
  },

  addBooking: (input) => {
    const booking: Booking = { id: nextId("bk"), ...input };
    set((state) => {
      const season = { ...state.season, bookings: [...state.season.bookings, booking] };
      return { season: logged(season, "created", fill(a.booked, { who: nameOf(season, season.me), machine: booking.machine, label: booking.label })) };
    });
    return booking;
  },

  removeBooking: (id) => set((state) => ({ season: { ...state.season, bookings: state.season.bookings.filter((booking) => booking.id !== id) } })),

  togglePreEvent: (key) =>
    set((state) => {
      const ticked = state.season.preEvent.includes(key);
      return { season: { ...state.season, preEvent: ticked ? state.season.preEvent.filter((entry) => entry !== key) : [...state.season.preEvent, key] } };
    }),

  setDesignTargets: (targets) => set((state) => ({ season: { ...state.season, race: { ...state.season.race, ...targets } } })),

  addReceipt: ({ what, amount, category }) => {
    set((state) => {
      const known = state.season.budget.some((line) => line.key === category);
      const budget = known ? state.season.budget.map((line) => (line.key === category ? { ...line, actual: Math.round((line.actual + amount) * 100) / 100 } : line)) : [...state.season.budget, { key: category, planned: 0, actual: amount }];
      const season = { ...state.season, budget };
      return { season: logged(season, "evidence", fill(a.receipt, { who: nameOf(season, season.me), what, amount: amount.toFixed(2) })) };
    });
    get().addEvidence({ type: "photo", title: fill(messages.screens.money.receiptDialog.evidence, { what, amount: amount.toFixed(2) }), section: "enterprise", linked: null, tag: "finance" });
  },

  addTalkPart: (input) => {
    const part: TalkPart = { id: nextId("tp"), ...input };
    set((state) => ({ season: { ...state.season, talk: [...state.season.talk, part] } }));
    return part;
  },

  updateTalkPart: (id, patch) => set((state) => ({ season: { ...state.season, talk: state.season.talk.map((part) => (part.id === id ? { ...part, ...patch } : part)) } })),

  removeTalkPart: (id) => set((state) => ({ season: { ...state.season, talk: state.season.talk.filter((part) => part.id !== id) } })),

  moveTalkPart: (id, by) =>
    set((state) => {
      const talk = [...state.season.talk];
      const from = talk.findIndex((part) => part.id === id);
      const to = from + by;
      if (from < 0 || to < 0 || to >= talk.length) return state;
      [talk[from], talk[to]] = [talk[to]!, talk[from]!];
      return { season: { ...state.season, talk } };
    }),

  addTalkTemplate: () => {
    const template = messages.pitch.templates.outline;
    set((state) => {
      const parts: TalkPart[] = template.map((entry) => ({ id: nextId("tp"), title: entry.title, area: entry.area as TalkPart["area"], speakerId: null, seconds: entry.seconds, notes: "" }));
      const season = { ...state.season, talk: [...state.season.talk, ...parts] };
      return { season: logged(season, "created", fill(a.talkPlanned, { who: nameOf(season, season.me), count: parts.length })) };
    });
    return template.length;
  },

  saveRehearsal: (input) => {
    const rehearsal: Rehearsal = { id: nextId("rh"), at: Date.now(), byId: get().season.me, ...input };
    set((state) => {
      const season = { ...state.season, rehearsals: [rehearsal, ...state.season.rehearsals] };
      return { season: logged(season, "test", fill(a.rehearsed, { who: nameOf(season, season.me), time: clock(rehearsal.totalS) })) };
    });
    return rehearsal;
  },

  addQuestion: (input) => {
    const question: JudgeQuestion = { id: nextId("q"), practisedAt: null, ...input };
    set((state) => ({ season: { ...state.season, questions: [...state.season.questions, question] } }));
    return question;
  },

  updateQuestion: (id, patch) => set((state) => ({ season: { ...state.season, questions: state.season.questions.map((question) => (question.id === id ? { ...question, ...patch } : question)) } })),

  removeQuestion: (id) => set((state) => ({ season: { ...state.season, questions: state.season.questions.filter((question) => question.id !== id) } })),

  practiseQuestion: (id) => get().updateQuestion(id, { practisedAt: Date.now() }),

  addQuestionTemplate: () => {
    // Only the usual questions the team does not already have, so pressing it twice adds nothing.
    const have = new Set(get().season.questions.map((question) => question.question.trim().toLowerCase()));
    const fresh = messages.pitch.templates.questions.filter((entry) => !have.has(entry.question.toLowerCase()));
    const questions: JudgeQuestion[] = fresh.map((entry) => ({ id: nextId("q"), interview: entry.interview as JudgeQuestion["interview"], question: entry.question, ownerId: null, points: "", practisedAt: null, confidence: 0 }));
    set((state) => ({ season: { ...state.season, questions: [...state.season.questions, ...questions] } }));
    return questions.length;
  },

  addStandItem: (input) => {
    const item: StandItem = { id: nextId("si"), ...input };
    set((state) => ({ season: { ...state.season, standItems: [...state.season.standItems, item] } }));
    return item;
  },

  updateStandItem: (id, patch) =>
    set((state) => {
      const item = state.season.standItems.find((entry) => entry.id === id);
      if (!item) return state;
      const season = { ...state.season, standItems: state.season.standItems.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)) };
      return patch.status === "ready" && item.status !== "ready" ? { season: logged(season, "build", fill(a.standReady, { who: nameOf(season, season.me), item: item.title })) } : { season };
    }),

  removeStandItem: (id) => set((state) => ({ season: { ...state.season, standItems: state.season.standItems.filter((item) => item.id !== id) } })),

  addPackingItem: (label) => set((state) => ({ season: { ...state.season, packing: [...state.season.packing, { id: nextId("pk"), label, packed: false }] } })),

  togglePacked: (id) => set((state) => ({ season: { ...state.season, packing: state.season.packing.map((item) => (item.id === id ? { ...item, packed: !item.packed } : item)) } })),

  addPackingTemplate: () => {
    const have = new Set(get().season.packing.map((item) => item.label.trim().toLowerCase()));
    const fresh = messages.pitch.templates.packing.filter((label) => !have.has(label.toLowerCase()));
    set((state) => ({ season: { ...state.season, packing: [...state.season.packing, ...fresh.map((label) => ({ id: nextId("pk"), label, packed: false }))] } }));
    return fresh.length;
  },

  setPitch: (patch) => set((state) => ({ season: { ...state.season, pitch: { ...state.season.pitch, ...patch } } })),

  setIdentity: (patch) =>
    set((state) => {
      const season = { ...state.season, identity: { ...state.season.identity, ...patch } };
      return { season: logged(season, "evidence", fill(a.identity, { who: nameOf(season, season.me) })) };
    }),

  logWheelChange: (seconds) =>
    set((state) => {
      const change: WheelChange = { id: nextId("wc"), memberId: state.season.me, seconds: Math.round(seconds * 10) / 10, at: Date.now() };
      const season = { ...state.season, wheelChanges: [change, ...state.season.wheelChanges] };
      return { season: logged(season, "test", fill(a.wheelChange, { who: nameOf(season, season.me), time: `${change.seconds.toFixed(1)} s` })) };
    }),

  setJobCover: (job, patch) =>
    set((state) => {
      const cover = state.season.cover.map((entry) => (entry.job === job ? { ...entry, ...patch } : entry));
      const season = { ...state.season, cover };
      const who = patch.holderId !== undefined ? patch.holderId : patch.backupId;
      if (!who) return { season };
      const jobName = messages.screens.team.jobs.names[job].toLowerCase();
      return { season: logged(season, "assigned", fill(patch.holderId !== undefined ? a.job : a.jobBackup, { who: nameOf(season, season.me), name: nameOf(season, who), job: jobName })) };
    }),

  setPortfolioPages: (key, pages) =>
    set((state) => ({
      season: { ...state.season, portfolios: state.season.portfolios.map((portfolio) => (portfolio.key === key ? { ...portfolio, pages: pages ?? 0, pagesByTeam: pages !== null } : portfolio)) },
    })),

  reset: () => set({ season: exampleSeason(), later: [] }),
}));
