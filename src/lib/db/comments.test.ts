// @vitest-environment node
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Tx } from "@/lib/db/client";
import { loadPresence, loadRows, saveChanges, touchPresence } from "@/lib/db/queries/workspace";
import * as schema from "@/lib/db/schema";
import { ALICE, BOB, CAROL, DAVE, createTestDatabase, seedPeople, type TestDatabase } from "./__tests__/harness";

/**
 * Comments on the work, mentors and presence against a throw-away database, under the same
 * row-level security the API runs with (docs/DECISIONS.md, 27 Sep 2026). Alice manages the team,
 * Bob is a member, Carol a mentor and Dave a teacher. Runs only with TEST_DATABASE_URL set.
 */
const ADMIN_URL = process.env.TEST_DATABASE_URL;

describe.skipIf(!ADMIN_URL)("comments, mentors and presence", () => {
  let database: TestDatabase;
  let teamId = "";

  function as<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
    const db = drizzle(database.sql, { schema });
    return db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('request.jwt.claims', ${JSON.stringify({ sub: userId, role: "authenticated" })}, true)`);
      await tx.execute(sql`set local role authenticated`);
      return fn(tx as unknown as Tx);
    });
  }
  const comment = (id: string, authorId: string, body: string, extra: Record<string, unknown> = {}) => ({ kind: "comments", id, data: { id, on: { type: "version", id: "v4" }, authorId, body, mentions: [], at: 1, ...extra } });
  const refused = { cause: { code: "42501" } };

  beforeAll(async () => {
    database = await createTestDatabase(ADMIN_URL!);
    await seedPeople(database.sql);
    const db = database.sql;
    const [team] = await db.begin(async (tx) => {
      await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: ALICE, role: "authenticated" })}, true)`;
      await tx.unsafe("set local role authenticated");
      return tx`select * from public.create_team('Falcon Racing', 'GB', 'development', '2026-27', 'Europe/London')`;
    });
    teamId = team!.id;
    await db`insert into public.members (team_id, user_id, role) values (${teamId}, ${BOB}, 'member'), (${teamId}, ${CAROL}, 'mentor'), (${teamId}, ${DAVE}, 'teacher')`;
    await as(ALICE, (tx) =>
      saveChanges(tx, teamId, ALICE, [
        { kind: "channels", id: "ch-general", data: { id: "ch-general", name: "general", kind: "channel", unread: 0 } },
        { kind: "messages", id: "m-1", data: { id: "m-1", channelId: "ch-general", body: "Slot booked" } },
        comment("cm-1", ALICE, "Can we go 0.4 mm thicker here?"),
      ]),
    );
  });

  afterAll(async () => {
    await database?.drop();
  });

  it("lets a teacher and a mentor read and write comments, their own only, and nothing else", async () => {
    for (const adult of [DAVE, CAROL]) {
      const { rows } = await as(adult, (tx) => loadRows(tx, teamId));
      // The work's discussion, yes; the team's chat, never.
      expect(rows.map((row) => `${row.kind}:${row.id}`)).toEqual(["comments:cm-1"]);
    }
    await as(DAVE, (tx) => saveChanges(tx, teamId, DAVE, [comment("cm-2", DAVE, "Northgate can do Tuesday at 13:00.", { replyTo: "cm-1" })]));
    await as(CAROL, (tx) => saveChanges(tx, teamId, CAROL, [comment("cm-3", CAROL, "Check the endplate at 25 m/s too.")]));
    await expect(as(DAVE, (tx) => saveChanges(tx, teamId, DAVE, [{ kind: "tasks", id: "t-9", data: { id: "t-9", title: "Book it" } }]))).rejects.toMatchObject(refused);
    await expect(as(CAROL, (tx) => saveChanges(tx, teamId, CAROL, [comment("cm-4", BOB, "Written in Bob's name")]))).rejects.toMatchObject(refused);
    // Nor may an adult rewrite a student's comment.
    await expect(as(DAVE, (tx) => saveChanges(tx, teamId, DAVE, [comment("cm-1", ALICE, "Changed")]))).rejects.toMatchObject(refused);
    const { rows } = await as(BOB, (tx) => loadRows(tx, teamId));
    expect(rows.filter((row) => row.kind === "comments").map((row) => row.id)).toEqual(["cm-1", "cm-2", "cm-3"]);
  });

  it("keeps what a comment says to its author, while anyone on the team may resolve its thread", async () => {
    await expect(as(BOB, (tx) => saveChanges(tx, teamId, BOB, [comment("cm-1", ALICE, "Bob's words now")]))).rejects.toMatchObject(refused);
    await as(BOB, (tx) => saveChanges(tx, teamId, BOB, [comment("cm-1", ALICE, "Can we go 0.4 mm thicker here?", { resolved: { byId: BOB, at: 2 } })]));
    await as(ALICE, (tx) => saveChanges(tx, teamId, ALICE, [comment("cm-1", ALICE, "Can we go 0.5 mm thicker here?", { resolved: { byId: BOB, at: 2 } })]));
    const { rows } = await as(DAVE, (tx) => loadRows(tx, teamId));
    expect(rows.find((row) => row.id === "cm-1")?.data).toMatchObject({ body: "Can we go 0.5 mm thicker here?", resolved: { byId: BOB } });
  });

  it("lets only the author or a manager remove a comment", async () => {
    await expect(as(BOB, (tx) => saveChanges(tx, teamId, BOB, [{ kind: "comments", id: "cm-3", data: null }]))).rejects.toMatchObject(refused);
    await as(CAROL, (tx) => saveChanges(tx, teamId, CAROL, [{ kind: "comments", id: "cm-3", data: null }]));
    await as(ALICE, (tx) => saveChanges(tx, teamId, ALICE, [{ kind: "comments", id: "cm-2", data: null }]));
    const { rows } = await as(BOB, (tx) => loadRows(tx, teamId));
    expect(rows.filter((row) => row.kind === "comments" && !row.deleted).map((row) => row.id)).toEqual(["cm-1"]);
  });

  it("says who else is here and where, for the last minute only, and nobody marks anyone else", async () => {
    await as(BOB, (tx) => touchPresence(tx, teamId, BOB, "car:v4"));
    await as(DAVE, (tx) => touchPresence(tx, teamId, DAVE, "plan"));
    expect(await as(ALICE, (tx) => loadPresence(tx, teamId, ALICE))).toEqual(expect.arrayContaining([expect.objectContaining({ userId: BOB, place: "car:v4" }), expect.objectContaining({ userId: DAVE, place: "plan" })]));
    // Your own row is not news to you.
    expect((await as(BOB, (tx) => loadPresence(tx, teamId, BOB))).map((row) => row.userId)).not.toContain(BOB);
    await database.sql`update public.presence set seen_at = now() - interval '2 minutes' where user_id = ${DAVE}`;
    expect((await as(ALICE, (tx) => loadPresence(tx, teamId, ALICE))).map((row) => row.userId)).toEqual([BOB]);
    await expect(as(BOB, (tx) => touchPresence(tx, teamId, ALICE, "race"))).rejects.toMatchObject(refused);
    await expect(as(BOB, (tx) => touchPresence(tx, teamId, BOB, "not a place!"))).rejects.toBeTruthy();
  });
});
