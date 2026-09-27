# CLAUDE.md — SubOne

You are building **SubOne** (called Pit Wall until 23 Sep 2026), a team workspace for STEM Racing (formerly F1 in Schools) teams. The name is the goal: a car under one second over the track. Race time is the product's centre (the Race section, `src/lib/race`); everything else gets the car to the track. Internal keys keep the old codename (`pitwall.*` in browser storage, the repo and package name) so nobody's saved data is lost; everything a person reads says SubOne.
Read `docs/SPEC.md` and `docs/DESIGN.md` fully before writing any code. They are the source of truth.
If something is not in the spec, do not invent it: ask, or leave a `TODO(spec)` comment and move on.

## Ground rules

1. **Never guess features.** Every screen, table, and AI feature is specified in `docs/SPEC.md` with acceptance criteria. Build to the criteria. If a criterion is ambiguous, ask one precise question and wait.
2. **Work in the ticket order** in `docs/SPEC.md` §12. Do not start a ticket whose dependencies are unfinished. One ticket per PR/commit group.
3. **Definition of done** for every ticket: acceptance criteria pass, `pnpm typecheck && pnpm lint && pnpm test` pass, no console errors in the browser, works at 390px width and 1280px width, light theme (the product is white-only, see DESIGN.md).
4. **Design is not optional.** Use the tokens in `docs/DESIGN.md`. No Tailwind default palette colours, no rounded-2xl cards, no gradients, no emoji in UI, no placeholder illustrations. `docs/reference/landing-prototype.html` is the visual reference for the marketing page.
5. **AI never writes submitted work.** See SPEC §9. AI outputs are labelled drafts, every call is logged to `ai_log`, and nothing AI-generated flows into a portfolio export automatically.
6. **Minors use this product.** No analytics SDKs, no third-party trackers, no ad pixels. Collect only what SPEC §10 lists. Never send raw chat messages to an AI model; send summaries built server-side.
7. **Security defaults.** All data access goes through Supabase with Row-Level Security; policies are in `supabase/migrations`. The browser never holds an AI API key; AI calls go through `app/api/ai/*` route handlers.
8. **Keep it fast.** Task tick, chat send, and board drag must feel instant (optimistic updates). 3D viewer loads lazily and never blocks the page.

## Stack (fixed — do not substitute)

- Next.js 15 (App Router, TypeScript, `src/` dir), React 19, pnpm
- Tailwind CSS 4 with tokens from `docs/DESIGN.md` mapped to CSS variables; shadcn/ui only for primitives (dialog, popover, dropdown), restyled to tokens
- Supabase: Postgres, Auth (magic link + Google + Apple), Storage, Realtime; `supabase` CLI with local dev via Docker
- Drizzle ORM for typed queries against the Supabase Postgres; migrations via Supabase SQL files
- TanStack Query for server state; Zustand for small client state
- 3D: `three`, `@react-three/fiber`, `@react-three/drei`; `occt-import-js` (WASM) in a Web Worker for STEP → mesh
- Charts/Gantt: hand-drawn SVG components (no chart library)
- PDF export: `@react-pdf/renderer` on a route handler
- AI: Vercel AI SDK with the Anthropic provider (default model: cheapest current Claude Haiku-class; upgrade per-feature only where SPEC says)
- Motion: `motion` (Framer Motion) for UI; GSAP only on the marketing page for the lights sequence
- Tests: Vitest + Testing Library; Playwright for 5 smoke flows listed in SPEC §12
- Hosting: Vercel; Supabase cloud (EU region)

## Repo layout

```
src/app/(marketing)/           landing page, privacy, terms
src/app/(app)/app/...          the product (auth required)
src/app/api/ai/*               AI route handlers (server only)
src/app/api/export/*           PDF export route handlers
src/components/ui/*            primitives
src/components/<feature>/*     feature components (plan, board, car, money, portfolio, chat, ai)
src/lib/db/*                   drizzle schema + queries
src/lib/planner/*              pure season-planner logic (unit tested)
src/lib/season/*               the season model: sample data, derivations, warnings, the store;
                               playbook.ts is every step a season asks for (words in en.json
                               under `playbook`), plan.ts the engine that dates and owns them,
                               reads coverage and picks each person's next move (plan.test.ts)
src/lib/race/*                 race time: model.ts (one run down the track, the cartridge's push
                               fitted to the team's runs, what each change is worth), derive.ts
                               (versions, starters, the summary the screens read), format.ts
src/components/race/*          the Race section: time to find, runs chart and log, start lights
src/lib/build/*                the build list: model.ts (each part's path, progress, what needs a
                               hand, the team's momentum), tips.ts (where each tip applies; the
                               words are in en.json under `tips`)
src/components/build/*         Car → Build, the part and log drawers, the Today work card
docs/research/build.md         parts, stages, the numbers the model is checked against, tip sources
docs/research/daily-use.md     what gets small student teams working, and what the product does about it
src/lib/brand.ts               the mark's path and the name's weight split (scripts/make-brand.mjs)
src/components/tour/*          the guided tour and the getting-started list
docs/research/season.md        what a season asks of a team, with sources and how sure we are
src/lib/season/persist.ts      the season as stored records and back, the diff, day-count shifting
src/lib/season/sync.ts         keeps the season on screen and the team's records in step (api/workspace)
src/lib/billing/*              Free and Pro: plans, entitlements, the Stripe calls; docs/LAUNCH.md
src/lib/car/engineering.ts     mass budget, drag per version, friction, measurements (unit tested)
docs/LAUNCH.md                 the launch audit: done, needed, the daily process, money, release train
src/lib/spec/*                 rule sets by class and season (rulesets/index.ts), a team's own figures and
                               confirmation (team.ts), the evaluator (unit tested)
src/lib/pitch/model.ts         the judged talk, interviews, stand and identity: plan, run-through report,
                               what to practise next (unit tested); screens in src/components/pitch
src/lib/race/noise.ts          whether a version beats the cartridges' scatter (Welch's t-test)
src/lib/season/jobs.ts         the five jobs every team has, holders, backups and gaps
src/lib/portfolio/limits.ts    a portfolio's page limit: the team's, the rule set's, or unknown
src/lib/cad/*                  loaders, STEP worker, version diff
src/workers/*                  web workers
supabase/migrations/*          SQL, incl. RLS policies
docs/                          SPEC.md, DESIGN.md, reference/
```

## Commands

`pnpm dev` · `pnpm typecheck` · `pnpm lint` · `pnpm test` · `pnpm e2e` · `pnpm supabase:start` · `pnpm supabase:reset` · `pnpm db:generate`

`node scripts/adopt-car.mjs <file>` takes a model exported from a design tool (a GLB, or the same file in base64) as the sample car's v4, moving any piece its export filed under the wrong part. With the built app on :3001: `pnpm car:demo` (the team's earlier v3 file, built and painted in the browser from `src/lib/car/race-car.ts` and `livery.ts`, and both files' sizes in `examples.json`) · `pnpm site:shots` (the site's product screenshots) · `pnpm site:graphics` (the front page's poster, the car renders, the share card, and the 3D viewer's stills of the sample cars in `public/demo`, photographed from `/render/car`; `ONLY=viewer` for just the stills) · `pnpm snapshot .snapshot` then `pnpm snapshot:check .snapshot` (the packaged site, checked under a content security policy) · `pnpm snapshot:pack` (the zip to hand to someone, which opens from a disk). After changing the car: `car:demo`, rebuild, then `site:graphics` and `site:shots`. `pnpm brand` redraws every file in `public/brand` and the favicon from `src/lib/brand.ts` and the name in `en.json`.

## Before you start each session

1. Read the ticket in SPEC §12 you are on; restate its acceptance criteria in your first message.
2. Check `docs/DECISIONS.md` (create it if missing) and append any decision you make that the spec did not cover, with date and reason.
3. Do not refactor unrelated code. Do not add dependencies not listed above without asking.

## Installed skills

`.claude/skills/` holds the design skills from `Leonxlnx/taste-skill`, installed with `npx skills add Leonxlnx/taste-skill` and pinned in `skills-lock.json`. They are guidance for landing pages and redesigns, not law. Where a skill disagrees with this file or `docs/DESIGN.md`, this file wins: no new dependencies without asking (several skills say to install official design-system packages), no placeholder photos, no grain or noise textures, no perpetual or scroll-triggered motion, no GSAP. The relevant ones for this product are `design-taste-frontend` and `redesign-existing-projects`; the image-generation skills need tools this environment does not have.

Also installed, from `emilkowalski/skills`: `animate`, `review-animations`, `improve-animations`, `find-animation-opportunities`, `animation-vocabulary`, `emil-design-eng`, `apple-design`, `mobile-native`, `ask-sonner`, `pick-ui-library`, `prototype`, `animate-expo` and `write-swift`. These agree with this file's motion rules (transform and opacity only, under 300 ms, `ease-out` on entrances, reduced motion shipped with the animation, and the first question is whether it should animate at all), so use `animate` when building motion and `review-animations` when checking it. `ask-sonner` matches the toaster this app already uses. `pick-ui-library` and `prototype` only run when named, and a library they recommend is still a dependency to ask about first. `animate-expo` and `write-swift` do not apply to this stack.

## MCP servers

`.mcp.json` registers the Playwright MCP server (`@playwright/mcp`) under the name `playwright`, through `scripts/playwright-mcp.mjs`. On your own computer that launcher runs the README command as is, with your Chrome and a visible window. In the Claude Code cloud container there is no Chrome and no display, so the launcher hands the server the pre-installed Chromium at `/opt/pw-browsers/chromium`, headless, without the sandbox the container cannot provide, and with software WebGL. The server's page snapshots land in `.playwright-mcp/`, which is ignored. Project-scope servers ask for approval the first time a session uses them.
