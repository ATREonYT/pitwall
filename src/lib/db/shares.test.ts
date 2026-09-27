// @vitest-environment node
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Tx } from "@/lib/db/client";
import { approveShareLink, createShareLink, listShareLinks, readSharedPage, stopShareLink } from "@/lib/db/queries/shares";
import { saveChanges } from "@/lib/db/queries/workspace";
import * as schema from "@/lib/db/schema";
import { ALICE, BOB, CAROL, DAVE, createTestDatabase, seedPeople, type TestDatabase } from "./__tests__/harness";

/**
 * Pages a team shares outside itself, against a throw-away database under the same row-level
 * security the app runs with (docs/DECISIONS.md, 27 Sep 2026). Alice manages the team, Bob is a
 * member, Carol a mentor and Dave a teacher. Runs only with TEST_DATABASE_URL set.
 */
const ADMIN_URL = process.env.TEST_DATABASE_URL;

describe.skipIf(!ADMIN_URL)("share links", () => {
  let database: TestDatabase;
  let teamId = "";

  function as<T>(userId: string | null, fn: (tx: Tx) => Promise<T>): Promise<T> {
    const db = drizzle(database.sql, { schema });
    return db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('request.jwt.claims', ${JSON.stringify(userId ? { sub: userId, role: "authenticated" } : { role: "anon" })}, true)`);
      await tx.execute(sql.raw(`set local role ${userId ? "authenticated" : "anon"}`));
      return fn(tx as unknown as Tx);
    });
  }
  const anyone = (token: string) => as(null, (tx) => readSharedPage(tx, token));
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
        { kind: "teamMeta", id: "_", data: { prefix: "FR", className: "Development", eventName: "Regional final", eventOn: "2027-01-23", deadlineOn: "2027-01-09", eventSet: true, startDate: "2026-09-21", totalWeeks: 18, fundraisingTarget: 1500 } },
        { kind: "versions", id: "v4", data: { id: "v4", name: "v4-front-wing", byId: BOB, date: "21 Sep", source: "onshape", massG: 49.1, dragN: 0.142, bestS: 1.198, decision: "Keep for CNC", why: "Gained 0.009 N", changelog: "Front wing +2 degrees", parts: 14, bboxMm: { length: 210, width: 65, height: 58 }, threadId: "ch-th-v4" } },
        { kind: "trackRuns", id: "tr-1", data: { id: "tr-1", versionId: "v4", daysAgo: 1, timeS: 1.198, reactionS: 0.18, starterId: BOB, note: "Bob launched it", _on: "2026-09-27" } },
        { kind: "sponsors", id: "sp-1", data: { id: "sp-1", name: "Northgate Engineering", contact: "jo@northgate.example", stage: "received", amount: 500, inKind: "CNC time", inKindValue: 300, obligations: [] } },
        { kind: "sponsors", id: "sp-2", data: { id: "sp-2", name: "Maybe Ltd", contact: "hi@maybe.example", stage: "prospect", amount: 0, inKind: "", obligations: [] } },
        { kind: "evidence", id: "e-1", data: { id: "e-1", type: "photo", title: "Test rig, run 14", section: "design_engineering", when: "20 Sep", byId: BOB, linked: null, image: "data:image/jpeg;base64,AAAA" } },
        { kind: "channels", id: "ch-general", data: { id: "ch-general", name: "general", kind: "channel", unread: 0 } },
        { kind: "messages", id: "m-1", data: { id: "m-1", channelId: "ch-general", body: "Slot booked" } },
        { kind: "tasks", id: "t-1", data: { id: "t-1", key: "FR-1", title: "Book the CNC slot", assigneeId: BOB } },
      ]),
    );
  });

  afterAll(async () => {
    await database?.drop();
  });

  it("keeps a manager's link waiting until an adult on the team approves it", async () => {
    const link = await as(ALICE, (tx) => createShareLink(tx, { teamId, userId: ALICE, kind: "profile", adult: false }));
    expect(link.approvedAt).toBeNull();
    expect(link.token).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(await anyone(link.token)).toBeNull();
    // The manager cannot approve it, nor can anyone else who is not an adult.
    await expect(as(ALICE, (tx) => approveShareLink(tx, link.id, ALICE))).rejects.toMatchObject(refused);
    const approved = await as(DAVE, (tx) => approveShareLink(tx, link.id, DAVE));
    expect(approved?.approvedBy).toBe(DAVE);
    expect(await anyone(link.token)).not.toBeNull();
  });

  it("lets only a manager or an adult make a link, and everyone on the team see them", async () => {
    await expect(as(BOB, (tx) => createShareLink(tx, { teamId, userId: BOB, kind: "profile", adult: false }))).rejects.toMatchObject(refused);
    // An adult's own link is approved as it is made.
    const mentor = await as(CAROL, (tx) => createShareLink(tx, { teamId, userId: CAROL, kind: "review", adult: true }));
    expect(mentor.approvedBy).toBe(CAROL);
    expect(new Date(mentor.expiresAt!).getTime() - Date.now()).toBeGreaterThan(13 * 86_400_000);
    const seen = await as(BOB, (tx) => listShareLinks(tx, teamId));
    expect(seen.map((link) => link.id)).toContain(mentor.id);
    // Nobody signed in reads the table itself.
    await expect(as(null, (tx) => tx.execute(sql`select * from public.share_links`))).rejects.toThrow();
  });

  it("shows the work and none of the people, the money, the photos, the chat or the invite code", async () => {
    const link = await as(DAVE, (tx) => createShareLink(tx, { teamId, userId: DAVE, kind: "review", adult: true }));
    const page = (await anyone(link.token))!;
    expect(page.team).toEqual({ name: "Falcon Racing", country: "GB", className: "development" });
    const kinds = new Set(page.rows.map((row) => row.kind));
    for (const kind of ["channels", "messages", "tasks", "members", "comments"]) expect(kinds.has(kind)).toBe(false);
    const text = JSON.stringify(page);
    for (const secret of [BOB, ALICE, "jo@northgate.example", "Bob launched it", "data:image", "Maybe Ltd", "1500", "inviteCode", "\"amount\"", "ch-th-v4"]) expect(text).not.toContain(secret);
    expect(page.rows.find((row) => row.kind === "sponsors")?.data).toEqual({ id: "sp-1", name: "Northgate Engineering", stage: "received", inKind: "CNC time" });
    expect(page.rows.find((row) => row.kind === "versions")?.data).toMatchObject({ bestS: 1.198, changelog: "Front wing +2 degrees" });
    expect(page.rows.find((row) => row.kind === "evidence")?.data).toMatchObject({ title: "Test rig, run 14" });
    // A profile shows less than a review: no portfolio evidence.
    const profile = await as(CAROL, (tx) => createShareLink(tx, { teamId, userId: CAROL, kind: "profile", adult: true }));
    expect((await anyone(profile.token))!.rows.some((row) => row.kind === "evidence")).toBe(false);
  });

  it("shows nothing once a link is stopped or out of date, and a stopped link stays stopped", async () => {
    const link = await as(CAROL, (tx) => createShareLink(tx, { teamId, userId: CAROL, kind: "profile", adult: true }));
    expect(await as(ALICE, (tx) => stopShareLink(tx, link.id))).not.toBeNull();
    expect(await anyone(link.token)).toBeNull();
    await expect(as(DAVE, (tx) => tx.execute(sql`update public.share_links set revoked_at = null where id = ${link.id}::uuid`))).rejects.toMatchObject(refused);
    // A review link made to end yesterday is over.
    const token = "x".repeat(32);
    await as(DAVE, (tx) => tx.execute(sql`insert into public.share_links (team_id, kind, token, created_by, approved_by, approved_at, expires_at) values (${teamId}::uuid, 'review', ${token}, ${DAVE}::uuid, ${DAVE}::uuid, now(), now() - interval '1 day')`));
    expect(await anyone(token)).toBeNull();
    // A review link cannot be made to last beyond a month.
    await expect(as(DAVE, (tx) => tx.execute(sql`insert into public.share_links (team_id, kind, token, created_by, approved_by, approved_at, expires_at) values (${teamId}::uuid, 'review', ${"y".repeat(32)}, ${DAVE}::uuid, ${DAVE}::uuid, now(), now() + interval '90 days')`))).rejects.toMatchObject(refused);
    // Nor made to be something else later.
    await expect(as(DAVE, (tx) => tx.execute(sql`update public.share_links set kind = 'review' where id = ${link.id}::uuid`))).rejects.toMatchObject(refused);
  });

  it("gives nothing for a token that was never made or is not a token", async () => {
    expect(await anyone("z".repeat(32))).toBeNull();
    expect(await anyone("' or 1=1 --")).toBeNull();
  });
});
