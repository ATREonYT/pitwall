"use client";

import { create } from "zustand";
import { blankSeason, localToday } from "@/lib/season/blank";
import { applyRows, diffSeasons, seasonWeek, type Change, type StoredRow } from "@/lib/season/persist";
import { useSeason } from "@/lib/season/store";
import { usePresence } from "@/lib/season/presence";
import { isObserver } from "@/lib/season/roles";
import type { Member, Season } from "@/lib/season/types";

/**
 * Keeps the season on screen and the team's copy on the server the same. Changes are saved a
 * moment after they are made, what teammates changed is fetched every few seconds while the page
 * is open, and nothing someone is still typing is overwritten by an older copy. A dropped
 * connection keeps the changes on the page and sends them when it comes back.
 */

export type SyncStatus = "idle" | "loading" | "saved" | "saving" | "offline" | "readonly" | "error";

interface SyncState {
  status: SyncStatus;
  teamId: string | null;
  role: Member["role"] | null;
  /** When the server last confirmed a save. */
  savedAt: number | null;
}

export const useSync = create<SyncState>(() => ({ status: "idle", teamId: null, role: null, savedAt: null }));

interface Payload {
  team: { id: string; name: string; className: string; inviteCode: string; fundraisingTarget: number | null };
  members: { userId: string; role: Member["role"]; name: string; email: string; joinedAt: string }[];
  me: string;
  role: Member["role"];
  rows: StoredRow[];
  seq: number;
  /** Who else had the workspace open in the last minute, and where. */
  presence?: { userId: string; place: string; seenAt: string }[];
}

/** This person's place for the next poll, when it is one the server keeps. */
function placeQuery(): string {
  const place = usePresence.getState().place;
  return /^[a-z0-9:_-]{0,64}$/.test(place) ? `&place=${encodeURIComponent(place)}` : "";
}

function applyPresence(payload: Payload) {
  if (!payload.presence) return;
  usePresence.getState().setOthers(payload.presence.map((row) => ({ memberId: row.userId, place: row.place, at: Date.parse(row.seenAt) })));
}

const SAVE_AFTER_MS = 700;
const POLL_MS = 10_000;
const RETRY_MAX_MS = 30_000;

let teamId: string | null = null;
/** The season as the server has it, in today's terms. */
let synced: Season | null = null;
let lastSeq = 0;
/** The newest number applied for each record, so a poll that looks back does not apply it twice. */
const applied = new Map<string, number>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pollTimer: ReturnType<typeof setTimeout> | null = null;
let busy: Promise<void> | null = null;
let retryMs = 2_000;
let unsubscribe: (() => void) | null = null;
let generation = 0;

function members(payload: Payload, startDate: string, totalWeeks: number, previous: Member[] = []): Member[] {
  return payload.members.map((row) => ({
    id: row.userId,
    name: row.name,
    email: row.email,
    role: row.role,
    job: previous.find((member) => member.id === row.userId)?.job ?? "",
    joinedWeek: seasonWeek(startDate, row.joinedAt.slice(0, 10), totalWeeks),
  }));
}

/** How much of each channel this person has read, kept in this browser. */
function readsKey() {
  return `pitwall.reads.${teamId}.${useSeason.getState().season.me}`;
}
function loadReads(): Record<string, number> {
  try {
    return JSON.parse(window.localStorage.getItem(readsKey()) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
}
function saveReads(reads: Record<string, number>) {
  try {
    window.localStorage.setItem(readsKey(), JSON.stringify(reads));
  } catch {
    // Unread counts then start again from the next visit.
  }
}

/** Unread counts from the messages others sent since this person last read each channel. */
function withUnread(season: Season): Season {
  const reads = loadReads();
  let changed = false;
  const channels = season.channels.map((channel) => {
    const since = reads[channel.id] ?? 0;
    const unread = season.messages.filter((message) => message.channelId === channel.id && message.authorId !== season.me && (message.at ?? 0) > since).length;
    if (unread === channel.unread) return channel;
    changed = true;
    return { ...channel, unread };
  });
  return changed ? { ...season, channels } : season;
}

function applyPayloadRows(rows: StoredRow[]): StoredRow[] {
  const fresh = rows.filter((row) => (applied.get(`${row.kind}:${row.id}`) ?? -1) < (row.seq ?? 0));
  for (const row of fresh) applied.set(`${row.kind}:${row.id}`, row.seq ?? 0);
  lastSeq = Math.max(lastSeq, ...rows.map((row) => row.seq ?? 0));
  return fresh;
}

async function request(input: string, init?: RequestInit): Promise<Response> {
  return fetch(input, { ...init, credentials: "same-origin", cache: "no-store" });
}

/** Loads the team's workspace, or starts a new team's from blank, and keeps it in step from then on. */
export async function startSync(id: string): Promise<void> {
  stopSync();
  const mine = ++generation;
  teamId = id;
  useSync.setState({ status: "loading", teamId: id, role: null, savedAt: null });
  let payload: Payload;
  try {
    const response = await request(`/api/workspace?team=${encodeURIComponent(id)}&since=0${placeQuery()}`);
    if (!response.ok) throw new Error(String(response.status));
    payload = (await response.json()) as Payload;
  } catch {
    if (mine === generation) useSync.setState({ status: "error" });
    return;
  }
  if (mine !== generation) return;
  applyPresence(payload);

  const today = localToday();
  const blank = blankSeason({ team: payload.team, members: [], me: payload.me, today });
  let season = applyRows(blank, applyPayloadRows(payload.rows));
  season = { ...season, members: members(payload, season.team.startDate, season.team.totalWeeks, season.members) };
  // The jobs record fills in what each person does, once the people themselves are known.
  season = applyRows(season, payload.rows.filter((row) => row.kind === "jobs"));
  season = withUnread(season);
  // A team that has never saved writes its blank season first, so every device starts the same.
  // A teacher or mentor never writes it: what they see is the team's, even when it is empty.
  synced = payload.rows.length === 0 && !isObserver(payload.role) ? null : season;
  useSeason.setState({ season, later: [] });
  useSync.setState({ status: isObserver(payload.role) ? "readonly" : "saved", role: payload.role, savedAt: payload.rows.length ? Date.now() : null });

  unsubscribe = useSeason.subscribe((state, previous) => {
    if (state.season === previous.season) return;
    noteReads(previous.season, state.season);
    scheduleSave();
  });
  if (payload.rows.length === 0 && !isObserver(payload.role)) scheduleSave(0);
  schedulePoll();
  window.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("online", onOnline);
  window.addEventListener("pagehide", onPageHide);
  window.addEventListener("beforeunload", onBeforeUnload);
}

export function stopSync() {
  generation += 1;
  if (saveTimer) clearTimeout(saveTimer);
  if (pollTimer) clearTimeout(pollTimer);
  saveTimer = pollTimer = null;
  unsubscribe?.();
  unsubscribe = null;
  synced = null;
  usePresence.getState().setOthers([]);
  lastSeq = 0;
  applied.clear();
  teamId = null;
  if (typeof window !== "undefined") {
    window.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("online", onOnline);
    window.removeEventListener("pagehide", onPageHide);
    window.removeEventListener("beforeunload", onBeforeUnload);
  }
}

/** A channel whose unread count was just cleared has been read up to now. */
function noteReads(before: Season, after: Season) {
  if (before.channels === after.channels) return;
  const cleared = after.channels.filter((channel) => channel.unread === 0 && (before.channels.find((entry) => entry.id === channel.id)?.unread ?? 0) > 0);
  if (cleared.length === 0) return;
  const reads = loadReads();
  for (const channel of cleared) reads[channel.id] = Date.now();
  saveReads(reads);
}

/**
 * What this person may send. A teacher's or a mentor's copy is for reading, but their own comments
 * on the work go to the team like anyone's; the server holds them to exactly that.
 */
function sendable(changes: Change[]): Change[] {
  return useSync.getState().status === "readonly" ? changes.filter((change) => change.kind === "comments") : changes;
}

function pendingChanges(): Change[] {
  return sendable(diffSeasons(synced, useSeason.getState().season));
}

function scheduleSave(delay = SAVE_AFTER_MS) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void run(save), delay);
}

function schedulePoll(delay = POLL_MS) {
  if (pollTimer) clearTimeout(pollTimer);
  pollTimer = setTimeout(() => void run(poll), delay);
}

/** Saves and polls one at a time, so a poll never lands in the middle of a save. */
async function run(step: () => Promise<void>) {
  while (busy) await busy;
  busy = step().finally(() => {
    busy = null;
  });
  await busy;
}

async function save() {
  if (!teamId) return;
  const readonly = useSync.getState().status === "readonly";
  const snapshot = useSeason.getState().season;
  const changes = sendable(diffSeasons(synced, snapshot));
  if (changes.length === 0) return;
  const mine = generation;
  if (!readonly) useSync.setState({ status: "saving" });
  try {
    const response = await request("/api/workspace", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ team: teamId, changes }) });
    if (mine !== generation) return;
    if (response.status === 403) {
      // A teacher's copy is for reading; stop trying rather than retry forever.
      synced = snapshot;
      useSync.setState({ status: "readonly" });
      return;
    }
    if (!response.ok) throw new Error(String(response.status));
    // A reader's save carried only their comments: the rest of their copy is not the team's.
    synced = readonly ? withRows(synced, snapshot, changes) : snapshot;
    retryMs = 2_000;
    useSync.setState(readonly ? { savedAt: Date.now() } : { status: "saved", savedAt: Date.now() });
    // Anything changed while the save was on its way goes next.
    if (pendingChanges().length > 0) scheduleSave(0);
  } catch {
    if (mine !== generation) return;
    if (!readonly) useSync.setState({ status: "offline" });
    scheduleSave(retryMs);
    retryMs = Math.min(RETRY_MAX_MS, retryMs * 2);
  }
}

async function poll() {
  if (!teamId) return;
  const mine = generation;
  if (document.visibilityState === "hidden") return;
  try {
    const response = await request(`/api/workspace?team=${encodeURIComponent(teamId)}&since=${lastSeq}${placeQuery()}`);
    if (mine !== generation) return;
    if (!response.ok) throw new Error(String(response.status));
    const payload = (await response.json()) as Payload;
    applyPresence(payload);
    const fresh = applyPayloadRows(payload.rows);
    const current = useSeason.getState().season;
    let next = current;
    if (fresh.length > 0) {
      // Records changed here and not yet saved stay as they are; the save that follows sends them.
      const dirty = new Set(diffSeasons(synced, current).map((change) => `${change.kind}:${change.id}`));
      const decoded = new Map();
      next = applyRows(current, fresh, (kind, id) => dirty.has(`${kind}:${id}`), decoded);
      synced = synced ? applyRows(synced, fresh, undefined, decoded) : synced;
    }
    const people = members(payload, next.team.startDate, next.team.totalWeeks, next.members);
    if (JSON.stringify(people) !== JSON.stringify(next.members)) {
      next = { ...next, members: people };
      if (synced) synced = { ...synced, members: people };
    }
    next = withUnread(next);
    if (next !== current) useSeason.setState({ season: next });
    if (useSync.getState().status === "offline") useSync.setState({ status: "saved" });
  } catch {
    // A missed poll is caught up by the next one; the saved state is unaffected.
  } finally {
    if (mine === generation) schedulePoll();
  }
}

/** The synced copy with just the comments a reader sent taken from what is on their screen. */
function withRows(base: Season | null, current: Season, changes: Change[]): Season | null {
  if (!base) return base;
  const sent = new Set(changes.map((change) => change.id));
  const kept = base.comments.filter((comment) => !sent.has(comment.id));
  const added = current.comments.filter((comment) => sent.has(comment.id));
  return { ...base, comments: [...kept, ...added] };
}

/** Fetches what changed now rather than at the next poll, after something changed the team itself. */
export function pollNow() {
  if (teamId) schedulePoll(0);
}

function onVisibility() {
  if (document.visibilityState === "visible") schedulePoll(0);
  else if (pendingChanges().length > 0) void beacon();
}

function onOnline() {
  retryMs = 2_000;
  scheduleSave(0);
  schedulePoll(0);
}

function onPageHide() {
  if (pendingChanges().length > 0) void beacon();
}

function onBeforeUnload(event: BeforeUnloadEvent) {
  if (pendingChanges().length === 0) return;
  // Only asks to stay when what is unsaved could not be sent on the way out.
  if (!beacon()) event.preventDefault();
}

/** Sends what is unsaved as the page goes away; the browser finishes it even after the tab closes. */
function beacon(): boolean {
  if (!teamId || typeof navigator.sendBeacon !== "function") return false;
  const snapshot = useSeason.getState().season;
  const changes = sendable(diffSeasons(synced, snapshot));
  if (changes.length === 0) return true;
  const body = JSON.stringify({ team: teamId, changes });
  // Beacons are small; a larger backlog keeps the page open to finish the save instead.
  if (body.length > 60_000) return false;
  const sent = navigator.sendBeacon("/api/workspace", new Blob([body], { type: "application/json" }));
  if (sent) synced = useSync.getState().status === "readonly" ? withRows(synced, snapshot, changes) : snapshot;
  return sent;
}
