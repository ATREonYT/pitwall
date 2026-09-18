"use client";

import { create } from "zustand";
import { exampleSeason } from "@/lib/season/example";
import { fill, messages } from "@/lib/messages";
import { parseCommand, type CommandResult } from "@/lib/season/commands";
import type { Checkin, Evidence, Id, LinkRef, Message, Season, SpecRecord, Sponsor, Task, TaskStatus } from "@/lib/season/types";

/**
 * The season in the browser. Actions are optimistic and synchronous; the tickets add the
 * server round trip behind each one without changing the call sites.
 */
interface SeasonState {
  season: Season;
  completeTask: (id: Id) => void;
  setTaskStatus: (id: Id, status: TaskStatus) => void;
  assignTask: (id: Id, memberId: Id | null) => void;
  addTask: (input: { title: string; milestoneId: Id; assigneeId: Id | null; estimateMin: number; dueInDays: number; priority?: Task["priority"] }) => Task;
  submitCheckin: (input: { done: string; doing: string; stuck: string }) => void;
  toggleObligation: (sponsorId: Id, index: number) => void;
  setSponsorStage: (sponsorId: Id, stage: Sponsor["stage"]) => void;
  saveSpecRecord: (versionId: Id, result: { passed: number; total: number; penalty: number }) => void;
  addEvidence: (input: { type: Evidence["type"]; title: string; section: Evidence["section"]; linked: LinkRef | null }) => Evidence;
  /** Sends a message, or runs the slash command it starts with. */
  sendMessage: (channelId: Id, body: string) => CommandResult;
  markRead: (channelId: Id) => void;
  reset: () => void;
}

let counter = 100;
const nextId = (prefix: string) => `${prefix}-${(counter += 1)}`;

function nextKey(season: Season): string {
  const max = season.tasks.reduce((best, task) => Math.max(best, Number(task.key.split("-")[1] ?? 0)), 0);
  return `${season.team.prefix}-${max + 1}`;
}

export const useSeason = create<SeasonState>((set, get) => ({
  season: exampleSeason(),

  completeTask: (id) => get().setTaskStatus(id, "done"),

  setTaskStatus: (id, status) =>
    set((state) => ({ season: { ...state.season, tasks: state.season.tasks.map((task) => (task.id === id ? { ...task, status, idleDays: 0 } : task)) } })),

  assignTask: (id, memberId) =>
    set((state) => ({ season: { ...state.season, tasks: state.season.tasks.map((task) => (task.id === id ? { ...task, assigneeId: memberId, idleDays: 0 } : task)) } })),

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
    set({ season: { ...season, tasks: [task, ...season.tasks] } });
    return task;
  },

  submitCheckin: (input) =>
    set((state) => {
      const checkin: Checkin = { id: nextId("c"), memberId: state.season.me, week: state.season.team.week, ...input };
      return { season: { ...state.season, checkins: [checkin, ...state.season.checkins] } };
    }),

  setSponsorStage: (sponsorId, stage) =>
    set((state) => ({ season: { ...state.season, sponsors: state.season.sponsors.map((sponsor) => (sponsor.id === sponsorId ? { ...sponsor, stage } : sponsor)) } })),
  toggleObligation: (sponsorId, index) =>
    set((state) => ({
      season: {
        ...state.season,
        sponsors: state.season.sponsors.map((sponsor) => (sponsor.id === sponsorId ? { ...sponsor, obligations: sponsor.obligations.map((obligation, i) => (i === index ? { ...obligation, done: !obligation.done } : obligation)) } : sponsor)),
      },
    })),

  saveSpecRecord: (versionId, result) =>
    set((state) => {
      const record: SpecRecord = { id: nextId("sr"), versionId, when: "Today", ...result };
      return { season: { ...state.season, specRecords: [record, ...state.season.specRecords] } };
    }),

  addEvidence: (input) => {
    const evidence: Evidence = { id: nextId("e"), when: messages.workspace.today, byId: get().season.me, ...input };
    set((state) => ({ season: { ...state.season, evidence: [evidence, ...state.season.evidence] } }));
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

  reset: () => set({ season: exampleSeason() }),
}));
