import { sql } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Server-only database access. Never import from client components or middleware.
 *
 * Product code goes through `withUser`, which runs a transaction as the `authenticated`
 * role with the user's id in the JWT claims, so every row-level security policy in
 * supabase/migrations applies exactly as it does through Supabase's API (CLAUDE.md rule 7).
 */
export type Db = PostgresJsDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

declare global {
  var __pitwallSql: ReturnType<typeof postgres> | undefined;
}

function getSql() {
  if (!globalThis.__pitwallSql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
    // Supabase's transaction pooler does not support prepared statements.
    globalThis.__pitwallSql = postgres(url, { prepare: false, max: 10 });
  }
  return globalThis.__pitwallSql;
}

/** Bypasses RLS. Only for trusted server work (never with user-supplied ids in the WHERE). */
export function getAdminDb(): Db {
  return drizzle(getSql(), { schema });
}

/** Runs `fn` as `userId` under RLS. Everything inside sees only what that user may see. */
export async function withUser<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  const claims = JSON.stringify({ sub: userId, role: "authenticated" });
  return getAdminDb().transaction(async (tx) => {
    await tx.execute(sql`select set_config('request.jwt.claims', ${claims}, true)`);
    await tx.execute(sql`set local role authenticated`);
    return fn(tx);
  });
}

/** Runs `fn` as nobody signed in (the `anon` role), for pages anyone with a link may open. */
export async function withAnon<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return getAdminDb().transaction(async (tx) => {
    await tx.execute(sql`select set_config('request.jwt.claims', '{"role":"anon"}', true)`);
    await tx.execute(sql`set local role anon`);
    return fn(tx);
  });
}

/** Closes the pooled connection. For tests and one-off scripts, never in request handling. */
export async function closeDb(): Promise<void> {
  await globalThis.__pitwallSql?.end();
  globalThis.__pitwallSql = undefined;
}
