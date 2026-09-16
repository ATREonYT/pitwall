import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";

/**
 * Creates a throw-away database on the superuser connection in TEST_DATABASE_URL, applies the
 * Supabase stub and every migration, and hands back a connection to it. Call `drop()` in afterAll.
 */
export interface TestDatabase {
  url: string;
  sql: postgres.Sql;
  drop: () => Promise<void>;
}

export async function createTestDatabase(adminUrl: string): Promise<TestDatabase> {
  const root = postgres(adminUrl, { max: 1 });
  const name = `pitwall_test_${process.pid}_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  await root.unsafe(`create database "${name}" template template0`);

  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  const sql = postgres(url.toString(), { max: 1 });

  const root_dir = process.cwd();
  await sql.unsafe(readFileSync(join(root_dir, "src/lib/db/__tests__/supabase-stub.sql"), "utf8"));
  const migrations = join(root_dir, "supabase/migrations");
  for (const file of readdirSync(migrations).filter((entry) => entry.endsWith(".sql")).sort()) {
    await sql.unsafe(readFileSync(join(migrations, file), "utf8"));
  }

  return {
    url: url.toString(),
    sql,
    async drop() {
      await sql.end();
      await root.unsafe(`drop database if exists "${name}"`);
      await root.end();
    },
  };
}

export const ALICE = "00000000-0000-4000-8000-000000000001";
export const BOB = "00000000-0000-4000-8000-000000000002";
export const CAROL = "00000000-0000-4000-8000-000000000003";
export const DAVE = "00000000-0000-4000-8000-000000000004";

/** Inserts four auth users; the migration's trigger creates their profiles. */
export async function seedPeople(sql: postgres.Sql) {
  const people = [
    [ALICE, "alice@example.com", { full_name: "Alice Manager" }],
    [BOB, "bob@example.com", {}],
    [CAROL, "carol@example.com", {}],
    [DAVE, "dave@example.com", { name: "Dave Teacher" }],
  ] as const;
  for (const [id, email, meta] of people) {
    await sql`insert into auth.users (id, email, raw_user_meta_data) values (${id}, ${email}, ${sql.json(meta)})`;
  }
}
