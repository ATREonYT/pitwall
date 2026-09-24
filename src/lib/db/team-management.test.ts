// @vitest-environment node
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ALICE, BOB, CAROL, DAVE, createTestDatabase, seedPeople, type TestDatabase } from "./__tests__/harness";

/** Running a team after it is made (SPEC §4.8), against a throw-away database. Runs only with TEST_DATABASE_URL. */
const ADMIN_URL = process.env.TEST_DATABASE_URL;

describe.skipIf(!ADMIN_URL)("running a team", () => {
  let database: TestDatabase;
  let db: postgres.Sql;
  let teamId = "";

  function as<T>(userId: string, fn: (tx: postgres.TransactionSql) => Promise<T>): Promise<T> {
    return db.begin(async (tx) => {
      await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: userId, role: "authenticated" })}, true)`;
      await tx.unsafe("set local role authenticated");
      return fn(tx);
    }) as Promise<T>;
  }

  beforeAll(async () => {
    database = await createTestDatabase(ADMIN_URL!);
    db = database.sql;
    await seedPeople(db);
    const [team] = await as(ALICE, (tx) => tx`select * from public.create_team('Falcon Racing', 'GB', 'development', '2026-27', 'Europe/London')`);
    teamId = team!.id;
    await db`insert into public.members (team_id, user_id, role) values (${teamId}, ${BOB}, 'member')`;
  });

  afterAll(async () => {
    await database?.drop();
  });

  it("gives the team a new code when a manager asks, and only then", async () => {
    const before = (await db`select invite_code as code from public.teams where id = ${teamId}`)[0]!.code;
    const fresh = (await as(ALICE, (tx) => tx`select public.rotate_invite_code(${teamId}) as code`))[0]!.code;
    expect(fresh).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(fresh).not.toBe(before);
    await expect(as(BOB, (tx) => tx`select public.rotate_invite_code(${teamId})`)).rejects.toMatchObject({ code: "42501" });
  });

  it("invites a teacher by email once, and the link works for that address only, once", async () => {
    const token = (await as(ALICE, (tx) => tx`select public.invite_teacher(${teamId}, ' Dave@Example.com ') as token`))[0]!.token;
    const again = (await as(ALICE, (tx) => tx`select public.invite_teacher(${teamId}, 'dave@example.com') as token`))[0]!.token;
    expect(again).toBe(token);
    await expect(as(BOB, (tx) => tx`select public.invite_teacher(${teamId}, 'x@example.com')`)).rejects.toMatchObject({ code: "42501" });
    await expect(as(CAROL, (tx) => tx`select * from public.accept_invite(${token})`)).rejects.toMatchObject({ code: "42501" });
    const [team] = await as(DAVE, (tx) => tx`select * from public.accept_invite(${token})`);
    expect(team!.id).toBe(teamId);
    const [membership] = await db`select role from public.members where team_id = ${teamId} and user_id = ${DAVE}`;
    expect(membership!.role).toBe("teacher");
    await expect(as(DAVE, (tx) => tx`select * from public.accept_invite(${token})`)).rejects.toMatchObject({ code: "P0002" });
  });

  it("lets a manager change roles but never leaves the team without one", async () => {
    await expect(as(ALICE, (tx) => tx`select public.set_member_role(${teamId}, ${ALICE}, 'member')`)).rejects.toMatchObject({ code: "P0001" });
    await expect(as(BOB, (tx) => tx`select public.set_member_role(${teamId}, ${BOB}, 'manager')`)).rejects.toMatchObject({ code: "42501" });
    await as(ALICE, (tx) => tx`select public.set_member_role(${teamId}, ${BOB}, 'manager')`);
    await as(BOB, (tx) => tx`select public.set_member_role(${teamId}, ${ALICE}, 'member')`);
    const roles = await db`select user_id, role from public.members where team_id = ${teamId} order by role`;
    expect(roles.find((row) => row.user_id === BOB)?.role).toBe("manager");
  });

  it("lets a manager remove someone, and anyone but the last manager leave", async () => {
    await expect(as(ALICE, (tx) => tx`select public.remove_member(${teamId}, ${DAVE})`)).rejects.toMatchObject({ code: "42501" });
    await as(BOB, (tx) => tx`select public.remove_member(${teamId}, ${DAVE})`);
    await expect(as(BOB, (tx) => tx`select public.leave_team(${teamId})`)).rejects.toMatchObject({ code: "P0001" });
    await as(ALICE, (tx) => tx`select public.leave_team(${teamId})`);
    const left = await db`select user_id from public.members where team_id = ${teamId}`;
    expect(left.map((row) => row.user_id)).toEqual([BOB]);
    await expect(as(CAROL, (tx) => tx`select public.leave_team(${teamId})`)).rejects.toMatchObject({ code: "42501" });
  });
});
