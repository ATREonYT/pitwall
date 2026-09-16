# Pit Wall

Team workspace for STEM Racing teams: a season plan built backwards from the deadline, a task board, 3D car versions with "what's new", a spec checker, a workshop log, sponsors and budget, portfolio evidence with PDF exports, team chat, and an AI race engineer that never writes submitted work.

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

`supabase:start`, `supabase:reset` and `db:generate` are added in T2.

Requires Node 22 and pnpm 10. Playwright is pinned to 1.56; run `pnpm exec playwright install chromium` once on a new machine.
