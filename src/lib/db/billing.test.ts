// @vitest-environment node
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Tx } from "@/lib/db/client";
import { loadTeamPlan, logAi, questionsThisMonth, recordEvent, saveInvoiceRequest, savePlan, seenEvent, teamForSubscription } from "@/lib/db/queries/billing";
import * as schema from "@/lib/db/schema";
import { ALICE, BOB, CAROL, DAVE, createTestDatabase, seedPeople, type TestDatabase } from "./__tests__/harness";

/** Plans, invoice requests and the AI log under row-level security. Runs only with TEST_DATABASE_URL. */
const ADMIN_URL = process.env.TEST_DATABASE_URL;

describe.skipIf(!ADMIN_URL)("paying for Pro, and counting questions", () => {
  let database: TestDatabase;
  let teamId = "";

  const admin = () => drizzle(database.sql, { schema });
  function as<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
    return admin().transaction(async (tx) => {
      await tx.execute(sql`select set_config('request.jwt.claims', ${JSON.stringify({ sub: userId, role: "authenticated" })}, true)`);
      await tx.execute(sql`set local role authenticated`);
      return fn(tx as unknown as Tx);
    });
  }

  beforeAll(async () => {
    database = await createTestDatabase(ADMIN_URL!);
    await seedPeople(database.sql);
    const created = await as(ALICE, async (tx) => [...((await tx.execute(sql`select id from public.create_team('Falcon Racing', 'GB', 'development', '2026-27', 'Europe/London')`)) as Iterable<{ id: string }>)]);
    teamId = created[0]!.id;
    await database.sql`insert into public.members (team_id, user_id, role) values (${teamId}, ${BOB}, 'member'), (${teamId}, ${DAVE}, 'teacher')`;
  });

  afterAll(async () => {
    await database?.drop();
  });

  it("starts every team on Free, and only the webhook's service role writes a plan", async () => {
    expect(await as(BOB, (tx) => loadTeamPlan(tx, teamId))).toEqual({ key: "free", status: "none", renews: null, via: null });
    await expect(as(ALICE, (tx) => tx.execute(sql`insert into public.team_plans (team_id, plan, status) values (${teamId}::uuid, 'pro', 'active')`))).rejects.toMatchObject({ cause: { code: "42501" } });
    await savePlan(admin(), teamId, { key: "pro", status: "active", renews: "2027-09-24", via: "card" }, { customer: "cus_1", subscription: "sub_1" });
    expect(await as(DAVE, (tx) => loadTeamPlan(tx, teamId))).toEqual({ key: "pro", status: "active", renews: "2027-09-24", via: "card" });
    expect(await as(CAROL, (tx) => loadTeamPlan(tx, teamId))).toMatchObject({ key: "free" });
    expect(await teamForSubscription(admin(), "sub_1")).toBe(teamId);
    await savePlan(admin(), teamId, { key: "free", status: "canceled", renews: null, via: null });
    expect(await teamForSubscription(admin(), "sub_1")).toBe(teamId);
  });

  it("handles each payment event once", async () => {
    expect(await seenEvent(admin(), "evt_1")).toBe(false);
    await recordEvent(admin(), "evt_1", "customer.subscription.updated");
    await recordEvent(admin(), "evt_1", "customer.subscription.updated");
    expect(await seenEvent(admin(), "evt_1")).toBe(true);
  });

  it("takes an invoice request from someone on the team, as themselves", async () => {
    await as(DAVE, (tx) => saveInvoiceRequest(tx, { teamId, userId: DAVE, school: "Northgate Academy", email: "bursar@northgate.example", teams: 2, note: "" }));
    await expect(as(CAROL, (tx) => saveInvoiceRequest(tx, { teamId, userId: CAROL, school: "X", email: "x@example.com", teams: 1, note: "" }))).rejects.toMatchObject({ cause: { code: "42501" } });
    await expect(as(BOB, (tx) => saveInvoiceRequest(tx, { teamId, userId: DAVE, school: "X", email: "x@example.com", teams: 1, note: "" }))).rejects.toMatchObject({ cause: { code: "42501" } });
  });

  it("logs each question as the person who asked and counts the team's month", async () => {
    const entry = { teamId, feature: "rules", model: "m", promptSummary: "Can the wing be wider?", inputHash: "h", outputText: "{}", tokensIn: 10, tokensOut: 5 };
    await as(BOB, (tx) => logAi(tx, { ...entry, userId: BOB }));
    await as(ALICE, (tx) => logAi(tx, { ...entry, userId: ALICE }));
    expect(await as(DAVE, (tx) => questionsThisMonth(tx, teamId))).toBe(2);
    await expect(as(DAVE, (tx) => logAi(tx, { ...entry, userId: DAVE }))).rejects.toMatchObject({ cause: { code: "42501" } });
    await expect(as(BOB, (tx) => logAi(tx, { ...entry, userId: ALICE }))).rejects.toMatchObject({ cause: { code: "42501" } });
  });
});
