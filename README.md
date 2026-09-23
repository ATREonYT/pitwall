# SubOne

Team workspace for school racing teams, built around one number: race time. It says how much time is still to find and where it is (a small physics model fitted to the team's own runs), logs every run off the timing gate, and trains the starter on a set of start lights. Around that sits the rest of a season: a season plan built backwards from the deadline, a task board, 3D car versions with "what's new", a spec checker, a workshop log, sponsors and budget, portfolio evidence with PDF exports, team chat, and an AI race engineer that never writes submitted work.

Read `CLAUDE.md`, then `docs/SPEC.md` and `docs/DESIGN.md`. They are the source of truth. Choices the spec did not cover are logged in `docs/DECISIONS.md`.

## Stack

Next.js 15 (App Router, `src/`), React 19, TypeScript, Tailwind CSS 4, pnpm. Supabase, Drizzle, TanStack Query, three.js and the rest arrive with their tickets (SPEC §12).

## Commands

```
pnpm install
pnpm dev          # http://localhost:3000
pnpm build && pnpm start
pnpm typecheck
pnpm lint
pnpm test         # Vitest unit tests
pnpm e2e          # Playwright smoke flows (starts the dev server itself)
```

## Local setup

1. Install Node 22, pnpm 10 and Docker Desktop.
2. `pnpm install`
3. `pnpm supabase:start` starts Postgres, Auth, the API and Mailpit in Docker. The first run downloads the images. It prints the API URL, the anon key and the service_role key.
4. Copy `.env.example` to `.env.local` and paste those values in. The local `DATABASE_URL` in the example is already right.
5. `pnpm supabase:reset` applies every migration in `supabase/migrations`.
6. `pnpm dev`, then open http://localhost:3000/login. Sign-in emails land in Mailpit at http://127.0.0.1:54324.

`pnpm supabase:stop` shuts the stack down. `pnpm exec supabase status` prints the keys again.

## Database changes

Edit `src/lib/db/schema.ts` (tables and row-level security policies), then `pnpm db:generate --name=<what_changed>`. Functions, triggers and grants go in a hand-written file from `pnpm db:generate:custom --name=<what_changed>`. `pnpm supabase:reset` applies the result locally.

The RLS test suite runs when `TEST_DATABASE_URL` points at a superuser connection, for example the local one from `.env.example`. It creates and drops its own database.

## Playwright

Playwright is pinned to 1.56; run `pnpm exec playwright install chromium` once on a new machine. Flows that need Supabase skip themselves unless `pnpm supabase:start` is running.
