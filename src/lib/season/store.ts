"use client";

import { create } from "zustand";
import { exampleSeason } from "@/lib/season/example";
import type { Checkin, Id, Message, Season, SpecRecord, Sponsor, Task, TaskStatus } from "@/lib/season/types";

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
  sendMessage: (channelId: Id, body: string) => void;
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

  sendMessage: (channelId, body) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    const state = get();
    let card: Message["card"] = null;
    if (trimmed.startsWith("/task ")) {
      const title = trimmed.slice(6).trim();
      if (title) {
        const channel = state.season.channels.find((entry) => entry.id === channelId);
        const linkedTask = channel?.linked?.type === "task" ? state.season.tasks.find((task) => task.id === channel.linked?.id) : undefined;
        const milestoneId = linkedTask?.milestoneId ?? state.season.milestones.find((milestone) => milestone.end >= state.season.team.week)?.id ?? state.season.milestones[0]!.id;
        const task = get().addTask({ title, milestoneId, assigneeId: null, estimateMin: 30, dueInDays: 7 });
        card = { type: "task", id: task.id };
      }
    }
    const message: Message = { id: nextId("msg"), channelId, authorId: state.season.me, when: "Now", body: trimmed, card };
    set((current) => ({ season: { ...current.season, messages: [...current.season.messages, message] } }));
  },

  markRead: (channelId) => set((state) => ({ season: { ...state.season, channels: state.season.channels.map((channel) => (channel.id === channelId ? { ...channel, unread: 0 } : channel)) } })),

  reset: () => set({ season: exampleSeason() }),
}));
