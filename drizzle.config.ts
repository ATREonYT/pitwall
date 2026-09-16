import { defineConfig } from "drizzle-kit";

/**
 * Drizzle writes SQL into supabase/migrations with timestamp prefixes, so the Supabase CLI
 * applies them in order (`pnpm supabase:reset`). Functions, triggers and grants that Drizzle
 * cannot express live in custom migrations created with `pnpm db:generate:custom --name=...`.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./supabase/migrations",
  migrations: { prefix: "timestamp" },
  schemaFilter: ["public"],
  entities: { roles: { provider: "supabase" } },
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
  },
  strict: true,
  verbose: true,
});
