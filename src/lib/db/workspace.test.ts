// @vitest-environment node
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Tx } from "@/lib/db/client";
import { loadMembers, loadRows, loadSingle, loadTeam, saveChanges } from "@/lib/db/queries/workspace";
import * as schema from "@/lib/db/schema";
import { ALICE, BOB, CAROL, DAVE, createTestDatabase, seedPeople, type TestDatabase } from "./__tests__/harness";

/**
 * The workspace records against a throw-away database, through the same queries the API uses and
 * under the same row-level security (SPEC §2, §10). Runs only with TEST_DATABASE_URL set.
 */
const ADMIN_URL = process.env.TEST_DATABASE_URL;

describe.skipIf(!ADMIN_URL)("the team's workspace records", () => {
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
    await db`insert into public.members (team_id, user_id, role) values (${teamId}, ${BOB}, 'member'), (${teamId}, ${DAVE}, 'teacher')`;
  });

  afterAll(async () => {
    await database?.drop();
  });

  it("lets a member write records and everyone on the team read them back in order", async () => {
    const seq = await as(ALICE, (tx) =>
      saveChanges(tx, teamId, ALICE, [
        { kind: "tasks", id: "t-1", data: { id: "t-1", title: "Book the CNC", _on: "2026-09-24" } },
        { kind: "tasks", id: "t-2", data: { id: "t-2", title: "Weigh the body", _on: "2026-09-24" } },
        { kind: "channels", id: "ch-general", data: { id: "ch-general", name: "general", kind: "channel", unread: 0 } },
        { kind: "messages", id: "m-1", data: { id: "m-1", channelId: "ch-general", body: "Slot booked" } },
        { kind: "checkins", id: "c-1", data: { id: "c-1", stuck: "Nothing" } },
        { kind: "activity", id: "a-1", data: { id: "a-1", kind: "commented", text: "Alice wrote in #general: Slot booked" } },
        { kind: "activity", id: "a-2", data: { id: "a-2", kind: "status", text: "Alice finished FR-1" } },
      ]),
    );
    expect(seq).toBeGreaterThan(0);
    const { rows } = await as(BOB, (tx) => loadRows(tx, teamId));
    expect(rows.map((row) => `${row.kind}:${row.id}`)).toEqual(["tasks:t-1", "tasks:t-2", "channels:ch-general", "messages:m-1", "checkins:c-1", "activity:a-1", "activity:a-2"]);
    expect((await as(BOB, (tx) => loadMembers(tx, teamId))).map((member) => member.role).sort()).toEqual(["manager", "member", "teacher"]);
    expect((await as(BOB, (tx) => loadTeam(tx, teamId)))?.name).toBe("Falcon Racing");
  });

  it("numbers every write, keeps the first number, and tombstones a removal", async () => {
    const before = (await as(ALICE, (tx) => loadRows(tx, teamId))).rows.find((row) => row.id === "t-1")!;
    await as(BOB, (tx) => saveChanges(tx, teamId, BOB, [{ kind: "tasks", id: "t-1", data: { id: "t-1", title: "Book the CNC for Tuesday" } }, { kind: "tasks", id: "t-2", data: null }]));
    const { rows, seq } = await as(ALICE, (tx) => loadRows(tx, teamId, before.seq));
    const edited = rows.find((row) => row.id === "t-1")!;
    expect(edited.seq).toBeGreaterThan(before.seq!);
    expect(edited.createdSeq).toBe(before.createdSeq);
    expect(edited.data).toMatchObject({ title: "Book the CNC for Tuesday" });
    expect(rows.find((row) => row.id === "t-2")).toMatchObject({ deleted: true, data: null });
    expect(seq).toBeGreaterThanOrEqual(edited.seq!);
  });

  it("shows nothing to someone off the team and refuses their writes", async () => {
    expect((await as(CAROL, (tx) => loadRows(tx, teamId))).rows).toEqual([]);
    expect(await as(CAROL, (tx) => loadTeam(tx, teamId))).toBeNull();
    await expect(as(CAROL, (tx) => saveChanges(tx, teamId, CAROL, [{ kind: "tasks", id: "t-9", data: { id: "t-9" } }]))).rejects.toMatchObject({ cause: { code: "42501" } });
  });

  it("lets a teacher read the plan but not the team's chat, check-ins or quoted chat, and never write", async () => {
    const kinds = (await as(DAVE, (tx) => loadRows(tx, teamId))).rows.map((row) => `${row.kind}:${row.id}`);
    expect(kinds).toContain("tasks:t-1");
    expect(kinds).toContain("activity:a-2");
    expect(kinds).not.toContain("messages:m-1");
    expect(kinds).not.toContain("channels:ch-general");
    expect(kinds).not.toContain("checkins:c-1");
    expect(kinds).not.toContain("activity:a-1");
    await expect(as(DAVE, (tx) => saveChanges(tx, teamId, DAVE, [{ kind: "tasks", id: "t-1", data: { id: "t-1", title: "Teacher edit" } }]))).rejects.toMatchObject({ cause: { code: "42501" } });
  });

  it("keeps a direct message between the two people in it", async () => {
    await as(ALICE, (tx) =>
      saveChanges(tx, teamId, ALICE, [
        { kind: "channels", id: "dm-ab", data: { id: "dm-ab", kind: "dm", members: [ALICE, BOB] } },
        { kind: "messages", id: "m-dm", data: { id: "m-dm", channelId: "dm-ab", body: "Private" } },
      ]),
    );
    const seenByBob = (await as(BOB, (tx) => loadRows(tx, teamId))).rows.map((row) => row.id);
    expect(seenByBob).toEqual(expect.arrayContaining(["dm-ab", "m-dm"]));
    const seenByCarolOnTeam = await database.sql`insert into public.members (team_id, user_id, role) values (${teamId}, ${CAROL}, 'member')`.then(() => as(CAROL, (tx) => loadRows(tx, teamId)));
    const ids = seenByCarolOnTeam.rows.map((row) => row.id);
    expect(ids).toContain("ch-general");
    expect(ids).not.toContain("dm-ab");
    expect(ids).not.toContain("m-dm");
  });

  it("reads a team's rules back as one value, for the race engineer on the server", async () => {
    expect(await as(BOB, (tx) => loadSingle(tx, teamId, "rules"))).toBeNull();
    const rules = { rulesetId: "development-2025-26", overrides: { "development-2025-26": { mass_g: { min: 61 } } }, confirmed: null };
    await as(ALICE, (tx) => saveChanges(tx, teamId, ALICE, [{ kind: "rules", id: "_", data: rules }]));
    expect(await as(BOB, (tx) => loadSingle(tx, teamId, "rules"))).toEqual(rules);
    // The teacher reads the rules the check runs against, like the rest of the plan.
    expect(await as(DAVE, (tx) => loadSingle(tx, teamId, "rules"))).toEqual(rules);
  });

  it("refuses a record that names someone else as its writer or has an unknown shape", async () => {
    await expect(as(BOB, (tx) => saveChanges(tx, teamId, ALICE, [{ kind: "tasks", id: "t-5", data: { id: "t-5" } }]))).rejects.toMatchObject({ cause: { code: "42501" } });
    await expect(as(BOB, (tx) => saveChanges(tx, teamId, BOB, [{ kind: "Bad kind", id: "x", data: { id: "x" } }]))).rejects.toMatchObject({ cause: { code: "23514" } });
  });
});
