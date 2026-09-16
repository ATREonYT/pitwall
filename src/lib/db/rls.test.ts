// @vitest-environment node
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ALICE, BOB, CAROL, DAVE, createTestDatabase, seedPeople, type TestDatabase } from "./__tests__/harness";

/**
 * Exercises supabase/migrations against a throw-away database (SPEC §10 RLS rules).
 * Runs only when TEST_DATABASE_URL points at a superuser connection; the suite creates and
 * drops its own database, so it is safe against a local `supabase start` instance.
 */
const ADMIN_URL = process.env.TEST_DATABASE_URL;

type Tx = postgres.TransactionSql;

describe.skipIf(!ADMIN_URL)("row-level security (SPEC §10)", () => {
  let database: TestDatabase;
  let db: postgres.Sql;
  let teamId = "";
  let code = "";

  /** Runs `fn` as `userId` under the `authenticated` role, or as `anon` when null: exactly what withUser() does. */
  function as<T>(userId: string | null, fn: (tx: Tx) => Promise<T>): Promise<T> {
    return db.begin(async (tx) => {
      if (userId) {
        const claims = JSON.stringify({ sub: userId, role: "authenticated" });
        await tx`select set_config('request.jwt.claims', ${claims}, true)`;
      }
      await tx.unsafe(`set local role ${userId ? "authenticated" : "anon"}`);
      return fn(tx);
    }) as Promise<T>;
  }

  beforeAll(async () => {
    database = await createTestDatabase(ADMIN_URL!);
    db = database.sql;
    await seedPeople(db);
  });

  afterAll(async () => {
    await database?.drop();
  });

  it("creates a profile row for every auth user", async () => {
    const rows = await db`select display_name from public.users order by email`;
    expect(rows.map((row) => row.display_name)).toEqual(["Alice Manager", "bob", "carol", "Dave Teacher"]);
  });

  it("create_team makes the caller manager and issues a six-character code", async () => {
    const [team] = await as(ALICE, (tx) => tx`select * from public.create_team('Team Alpha', 'il', 'professional', '2026-27', 'Asia/Jerusalem')`);
    teamId = team!.id;
    code = team!.invite_code;
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(team!.country).toBe("IL");
    const [membership] = await db`select role from public.members where team_id = ${teamId} and user_id = ${ALICE}`;
    expect(membership!.role).toBe("manager");
  });

  it("join_team accepts an untidy code and adds a member", async () => {
    const untidy = ` ${code.slice(0, 3).toLowerCase()}-${code.slice(3)} `;
    const [team] = await as(BOB, (tx) => tx`select id from public.join_team(${untidy})`);
    expect(team!.id).toBe(teamId);
    const [membership] = await db`select role from public.members where team_id = ${teamId} and user_id = ${BOB}`;
    expect(membership!.role).toBe("member");
  });

  it("join_team rejects an unknown code with P0002", async () => {
    await expect(as(CAROL, (tx) => tx`select public.join_team('ZZZZZZ')`)).rejects.toMatchObject({ code: "P0002" });
  });

  it("only members can see a team", async () => {
    expect((await as(ALICE, (tx) => tx`select id from public.teams`)).length).toBe(1);
    expect((await as(BOB, (tx) => tx`select id from public.teams`)).length).toBe(1);
    expect((await as(CAROL, (tx) => tx`select id from public.teams`)).length).toBe(0);
  });

  it("only the manager can change the team", async () => {
    const byBob = await as(BOB, (tx) => tx`update public.teams set name = 'Hacked' where id = ${teamId} returning id`);
    expect(byBob.length).toBe(0);
    const byAlice = await as(ALICE, (tx) => tx`update public.teams set name = 'Team Alpha Prime' where id = ${teamId} returning name`);
    expect(byAlice[0]?.name).toBe("Team Alpha Prime");
  });

  it("members cannot add members or invites; managers can", async () => {
    await expect(
      as(BOB, (tx) => tx`insert into public.members (team_id, user_id, role) values (${teamId}, ${CAROL}, 'member')`),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(
      as(BOB, (tx) => tx`insert into public.invites (team_id, email) values (${teamId}, 'teacher@example.com')`),
    ).rejects.toMatchObject({ code: "42501" });

    const invite = await as(ALICE, (tx) => tx`insert into public.invites (team_id, email) values (${teamId}, 'teacher@example.com') returning role`);
    expect(invite[0]?.role).toBe("teacher");
    const teacher = await as(ALICE, (tx) => tx`insert into public.members (team_id, user_id, role) values (${teamId}, ${DAVE}, 'teacher') returning role`);
    expect(teacher[0]?.role).toBe("teacher");
  });

  it("teachers read but never write", async () => {
    expect((await as(DAVE, (tx) => tx`select id from public.teams`)).length).toBe(1);
    expect((await as(DAVE, (tx) => tx`select user_id from public.members`)).length).toBe(3);
    expect((await as(DAVE, (tx) => tx`update public.teams set name = 'Nope' where id = ${teamId} returning id`)).length).toBe(0);
    await expect(
      as(DAVE, (tx) => tx`insert into public.invites (team_id, email) values (${teamId}, 'x@example.com')`),
    ).rejects.toMatchObject({ code: "42501" });
  });

  it("profiles are visible to teammates only", async () => {
    const seenByBob = await as(BOB, (tx) => tx`select id from public.users order by email`);
    expect(seenByBob.map((row) => row.id)).toEqual([ALICE, BOB, DAVE]);
    const seenByCarol = await as(CAROL, (tx) => tx`select id from public.users order by email`);
    expect(seenByCarol.map((row) => row.id)).toEqual([CAROL]);
  });

  it("users may edit only their own profile", async () => {
    const other = await as(BOB, (tx) => tx`update public.users set display_name = 'Nope' where id = ${ALICE} returning id`);
    expect(other.length).toBe(0);
    const self = await as(BOB, (tx) => tx`update public.users set display_name = 'Bob Builder' where id = ${BOB} returning display_name`);
    expect(self[0]?.display_name).toBe("Bob Builder");
  });

  it("the anon role has no access at all", async () => {
    await expect(as(null, (tx) => tx`select id from public.teams`)).rejects.toMatchObject({ code: "42501" });
  });
});
