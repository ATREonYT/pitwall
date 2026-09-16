// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ALICE, BOB, CAROL, createTestDatabase, seedPeople, type TestDatabase } from "../__tests__/harness";
import { PG_NO_DATA_FOUND, pgErrorCode } from "@/lib/db/errors";

/**
 * The Drizzle path the app really uses: withUser() impersonation plus the query helpers,
 * against a throw-away database with every migration applied. Needs TEST_DATABASE_URL.
 */
const ADMIN_URL = process.env.TEST_DATABASE_URL;

describe.skipIf(!ADMIN_URL)("team queries through withUser()", () => {
  let database: TestDatabase;

  beforeAll(async () => {
    database = await createTestDatabase(ADMIN_URL!);
    process.env.DATABASE_URL = database.url;
    await seedPeople(database.sql);
  });

  afterAll(async () => {
    const { closeDb } = await import("@/lib/db/client");
    await closeDb();
    await database?.drop();
  });

  it("creates, joins and lists teams under row-level security", async () => {
    const { withUser } = await import("@/lib/db/client");
    const { createTeam, isMemberOf, joinTeam, listMemberships } = await import("@/lib/db/queries/teams");
    const { teams } = await import("@/lib/db/schema");

    const team = await withUser(ALICE, (tx) =>
      createTeam(tx, { name: "  Team Drizzle ", country: "il", class: "development", seasonLabel: "2026-27", timezone: "Asia/Jerusalem" }),
    );
    expect(team.name).toBe("Team Drizzle");
    expect(team.country).toBe("IL");
    expect(team.class).toBe("development");
    expect(team.inviteCode).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);

    const joined = await withUser(BOB, (tx) => joinTeam(tx, ` ${team.inviteCode.toLowerCase()} `));
    expect(joined.id).toBe(team.id);

    const bobsTeams = await withUser(BOB, (tx) => listMemberships(tx, BOB));
    expect(bobsTeams.map((membership) => [membership.team.id, membership.role])).toEqual([[team.id, "member"]]);

    const alicesTeams = await withUser(ALICE, (tx) => listMemberships(tx, ALICE));
    expect(alicesTeams[0]?.role).toBe("manager");

    const unknownCode = await withUser(CAROL, (tx) => joinTeam(tx, "ZZZZZZ")).catch((error: unknown) => error);
    expect(pgErrorCode(unknownCode)).toBe(PG_NO_DATA_FOUND);
    expect(await withUser(CAROL, (tx) => isMemberOf(tx, team.id, CAROL))).toBe(false);
    expect(await withUser(CAROL, (tx) => tx.select().from(teams))).toEqual([]);
    expect(await withUser(BOB, (tx) => isMemberOf(tx, team.id, BOB))).toBe(true);
  });
});
