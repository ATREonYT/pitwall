import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Change, StoredRow } from "@/lib/season/persist";
import { usePresence } from "@/lib/season/presence";
import { useSeason } from "@/lib/season/store";
import { pollNow, startSync, stopSync, useSync } from "@/lib/season/sync";

const TEAM = "00000000-0000-4000-8000-0000000000aa";
const ME = "00000000-0000-4000-8000-000000000001";
const MAYA = "00000000-0000-4000-8000-000000000002";

/** The API's behaviour in memory: numbered writes, reads since a number, a teacher kept to comments. */
class FakeServer {
  rows = new Map<string, StoredRow>();
  seq = 0;
  role: "manager" | "teacher" = "manager";
  down = false;
  posts: Change[][] = [];
  /** Where each poll said this person was. */
  places: (string | null)[] = [];
  presence: { userId: string; place: string; seenAt: string }[] = [];

  write(changes: Change[]) {
    for (const change of changes) {
      const key = `${change.kind}:${change.id}`;
      const was = this.rows.get(key);
      this.seq += 1;
      this.rows.set(key, { kind: change.kind, id: change.id, data: change.data, deleted: change.data === null, seq: this.seq, createdSeq: was?.createdSeq ?? this.seq });
    }
  }

  fetch = async (input: string, init?: RequestInit): Promise<Response> => {
    if (this.down) throw new TypeError("offline");
    const url = new URL(input, "http://localhost");
    if (init?.method === "POST") {
      if (this.role === "teacher" && (JSON.parse(String(init.body)) as { changes: Change[] }).changes.some((change) => change.kind !== "comments")) return new Response("{}", { status: 403 });
      const body = JSON.parse(String(init.body)) as { changes: Change[] };
      this.posts.push(body.changes);
      this.write(body.changes);
      return Response.json({ seq: this.seq });
    }
    const since = Number(url.searchParams.get("since") ?? 0);
    this.places.push(url.searchParams.get("place"));
    return Response.json({
      team: { id: TEAM, name: "North Star Racing", className: "entry", inviteCode: "ABCDEF", fundraisingTarget: null },
      members: [
        { userId: ME, role: this.role, name: "Sam", email: "sam@example.com", joinedAt: new Date().toISOString() },
        { userId: MAYA, role: "member", name: "Maya", email: "maya@example.com", joinedAt: new Date().toISOString() },
      ],
      me: ME,
      role: this.role,
      rows: [...this.rows.values()].filter((row) => (row.seq ?? 0) > since),
      seq: this.seq,
      presence: this.presence,
    });
  };
}

let server: FakeServer;
const season = () => useSeason.getState().season;

beforeEach(() => {
  vi.useFakeTimers();
  server = new FakeServer();
  vi.stubGlobal("fetch", server.fetch);
  window.localStorage.clear();
});

afterEach(() => {
  stopSync();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  useSeason.getState().reset();
});

describe("keeping the team's workspace in step", () => {
  it("opens a new team blank, with its own people, and saves that blank season once", async () => {
    await startSync(TEAM);
    expect(season().team.name).toBe("North Star Racing");
    expect(season().members.map((member) => member.name)).toEqual(["Sam", "Maya"]);
    expect(season().tasks).toEqual([]);
    await vi.advanceTimersByTimeAsync(50);
    expect(server.posts.length).toBe(1);
    expect(server.rows.has("channels:ch-general")).toBe(true);
    expect(useSync.getState().status).toBe("saved");
  });

  it("saves only what changed, shortly after it changed", async () => {
    await startSync(TEAM);
    await vi.advanceTimersByTimeAsync(50);
    useSeason.getState().addVersion({ name: "v1-baseline", notes: "" });
    await vi.advanceTimersByTimeAsync(300);
    expect(server.posts.length).toBe(1);
    await vi.advanceTimersByTimeAsync(600);
    const last = server.posts.at(-1)!;
    expect(last.map((change) => change.kind)).toContain("versions");
    expect(last.some((change) => change.kind === "channels")).toBe(false);
  });

  it("brings in what a teammate changed, and never overwrites what is still being saved here", async () => {
    await startSync(TEAM);
    await vi.advanceTimersByTimeAsync(50);
    server.write([{ kind: "trackRuns", id: "tr-maya", data: { id: "tr-maya", versionId: "v1", daysAgo: 0, timeS: 1.21, reactionS: null, starterId: null, note: "", _on: season().team.today } }]);
    await vi.advanceTimersByTimeAsync(10_100);
    expect(season().trackRuns.map((run) => run.id)).toEqual(["tr-maya"]);

    // Changed here and not yet saved, while a teammate's older copy arrives: this one stays.
    useSeason.getState().setRaceTarget(1.1);
    server.write([{ kind: "race", id: "_", data: { targetS: 1.3 } }]);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(season().race.targetS).toBe(1.1);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(server.rows.get("race:_")?.data).toMatchObject({ targetS: 1.1 });
  });

  it("keeps changes through a dropped connection and sends them when it is back", async () => {
    await startSync(TEAM);
    await vi.advanceTimersByTimeAsync(50);
    server.down = true;
    useSeason.getState().addVersion({ name: "v2-shroud", notes: "" });
    await vi.advanceTimersByTimeAsync(800);
    expect(useSync.getState().status).toBe("offline");
    server.down = false;
    await vi.advanceTimersByTimeAsync(2_500);
    expect([...server.rows.values()].some((row) => row.kind === "versions" && (row.data as { name?: string } | null)?.name === "v2-shroud")).toBe(true);
    expect(useSync.getState().status).toBe("saved");
  });

  it("gives a teacher a read-only copy and never writes for them", async () => {
    server.write([{ kind: "race", id: "_", data: { targetS: 1.15 } }]);
    server.role = "teacher";
    await startSync(TEAM);
    expect(useSync.getState().status).toBe("readonly");
    expect(season().race.targetS).toBe(1.15);
    useSeason.getState().setRaceTarget(1.0);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(server.posts.length).toBe(0);
  });

  it("sends a teacher's own comments on the work, and nothing else they change", async () => {
    server.role = "teacher";
    await startSync(TEAM);
    useSeason.getState().setRaceTarget(1.0);
    const comment = useSeason.getState().addComment({ on: { type: "version", id: "v1" }, body: "@Maya what changed on the rig?" })!;
    await vi.advanceTimersByTimeAsync(2_000);
    expect(server.posts.length).toBe(1);
    expect(server.posts[0]!.map((change) => `${change.kind}:${change.id}`)).toEqual([`comments:${comment.id}`]);
    expect(useSync.getState().status).toBe("readonly");
    // Sent once: the next save has nothing of theirs left to send.
    await vi.advanceTimersByTimeAsync(12_000);
    expect(server.posts.length).toBe(1);
  });

  it("says where this person is with each poll, and who else is here", async () => {
    server.presence = [{ userId: MAYA, place: "car:v1", seenAt: new Date().toISOString() }];
    await startSync(TEAM);
    expect(usePresence.getState().others).toEqual([{ memberId: MAYA, place: "car:v1", at: expect.any(Number) }]);
    usePresence.getState().setPlace("race");
    pollNow();
    await vi.advanceTimersByTimeAsync(50);
    expect(server.places.at(-1)).toBe("race");
    // A place the server would not keep is not sent at all.
    usePresence.getState().setPlace("Car V1!");
    pollNow();
    await vi.advanceTimersByTimeAsync(50);
    expect(server.places.at(-1)).toBeNull();
    stopSync();
    expect(usePresence.getState().others).toEqual([]);
  });

  it("counts unread messages from others since this person last read the channel", async () => {
    await startSync(TEAM);
    await vi.advanceTimersByTimeAsync(50);
    server.write([{ kind: "messages", id: "m-1", data: { id: "m-1", channelId: "ch-general", authorId: MAYA, when: "10:00", at: Date.now(), body: "Wheels are printed", card: null } }]);
    await vi.advanceTimersByTimeAsync(10_100);
    expect(season().channels.find((channel) => channel.id === "ch-general")?.unread).toBe(1);
    useSeason.getState().markRead("ch-general");
    await vi.advanceTimersByTimeAsync(10_100);
    expect(season().channels.find((channel) => channel.id === "ch-general")?.unread).toBe(0);
    // Reading a channel is this person's own business: it never becomes a write for the team.
    expect(server.posts.slice(1).flat().some((change) => change.kind === "channels")).toBe(false);
  });
});
