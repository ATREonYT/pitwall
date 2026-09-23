# Pit Wall: project brief, written as a prompt

> The product was renamed **SubOne** on 23 Sep 2026 (see `docs/DECISIONS.md`). This brief keeps the working name it was written with.

Copy everything in this file into the first message of a conversation with an AI assistant, or hand it to a collaborator. It explains what the project is, what has been decided, what exists today, and the rules any work has to respect. Everything below is decided unless it is marked **OPEN**.

Last updated: 18 September 2026. Owner: Alex (GitHub `ATREonYT`). Repository: `ATREonYT/pitwall` (private).

---

## 0. Instructions for the assistant reading this

You are helping Alex build **Pit Wall**, a team workspace for STEM Racing teams (the school competition formerly called F1 in Schools). Read this whole brief before answering. Then:

1. **Do not invent features.** Everything the product does is listed here and in `docs/SPEC.md` in the repo, with acceptance criteria. If something is not specified, say so and ask one precise question instead of guessing.
2. **Respect the constraints in section 12** (AI never writes submitted work, minors use the product, no trackers, fixed tech stack, copy rules). They are not preferences; they are the product.
3. **Match the vocabulary.** Use the names in this brief for screens, roles, tables and tickets so your output can be dropped into the project without translation.
4. **Ask which task Alex wants help with** if the request is broad. Typical asks: writing or reviewing code for a ticket, designing a screen, writing copy for the landing page, writing docs for teams or teachers, planning the beta.
5. **Keep it honest.** If you cannot verify something (a regulation value, a library version), say that it must be checked rather than presenting it as fact.

---

## 1. What Pit Wall is, in one paragraph

Pit Wall is a **web app** (installable as a PWA, phone-first, works on laptops) where a STEM Racing team of 3 to 6 students plus a teacher runs their whole season: a season plan generated backwards from the competition date, a task board with owners and workload, a 3D viewer that shows the latest version of the car imported straight from CAD with the newest parts highlighted, a spec checker against the year's technical regulations, a workshop log, sponsors and budget, evidence collection that exports to judge-ready PDF pages, team chat with threads on tasks and car versions, and an **AI race engineer that coaches, warns and summarises but never writes submitted work**. A public landing page explains this and collects beta requests.

**Not in version 1:** native iOS or Android apps, multi-team organiser dashboards, payments, public team pages, video calls, and CFD simulation of any kind.

**What "good" looks like at the end of v1:** a team of six can sign up on their phones in two minutes, get a plan for their real deadline, run their week from Today and Chat, upload their car from Onshape or a STEP file and see on the pit display what changed in v4, catch a 10-point mass penalty before the scrutineers do, and export a project management portfolio pack a judge would recognise, with an AI-use log a teacher would sign.

---

## 2. The problem it solves

STEM Racing teams design, manufacture and race a small CO2-powered car, and are judged on far more than the race. At a World Final about 1,000 points are available and only about 250 of them are for racing; the rest is judged on engineering, project management and enterprise portfolios, verbal presentations, the pit display and scrutineering. The season is a race against the calendar: a late digital submission costs points, an underweight car costs points per gram, an out-of-spec dimension costs points per millimetre, and a rushed build shows in every judged category.

Today a typical team juggles about five separate apps (chat, spreadsheets, CAD, shared drives, slides) and the project management portfolio gets written in a panic the week before the deadline. Pit Wall puts the plan, the work, the car, the money, the evidence and the conversation in one place, and makes the portfolio a by-product of running the season properly.

Pit Wall is **free for teams**. It works like their other sponsors: teams get everything free and in return Pit Wall is named as a software partner on the pit display, in the portfolio and on social media, which counts toward the team's Enterprise score. Schools and organisers get a read-only teacher dashboard; partners (suppliers, software vendors) can appear where teams plan.

---

## 3. Users and roles

| Role | Who | Can |
|---|---|---|
| `manager` | Team manager (a student) | Everything a member can, plus edit milestones and dates, manage members and roles, export, connect CAD, delete the team |
| `member` | Design engineer, manufacturing engineer, marketing lead, others | Read and write tasks, car, money, portfolio, chat; edit own settings |
| `teacher` | Supervising adult | Read-only on Plan, Board, Car, Money, Portfolio; can read the AI log; **cannot** read chat or private check-in text; receives a weekly digest |

A user can belong to several teams (a teacher of three teams, for example). The active team is chosen in the top bar. Minimum age 13 is stated at sign-up.

---

## 4. Information architecture

```
/                         Marketing landing (public)
/privacy /terms           Static (public)
/login                    Magic link + Google + Apple
/onboarding               create-or-join → season setup → invite
/app                      redirects to /app/today
/app/today                Today
/app/plan                 Timeline · Board · Workload · Risks (tabs)
/app/car                  Versions · 3D viewer · Spec check · Workshop (tabs)
/app/car/v/[id]           Version detail (3D + data + thread)
/app/money                Sponsors · Budget (tabs)
/app/portfolio            Evidence · Checklist · Exports (tabs)
/app/chat                 Channels + threads + DMs
/app/chat/[channelId]
/app/team                 Members, roles, invite, teacher access
/app/team/handbook        Wiki
/app/team/ai-log          AI-use log + export
/app/settings             Profile, exam blackouts, quiet hours, delete account
```

Navigation: on wide screens a left sidebar with icons and labels; on phones a five-item bottom bar: **Today · Plan · Car · Chat · More** (More opens Money, Portfolio, Team, Settings). Chat gets a bottom slot because it is the highest-frequency screen after Today.

---

## 5. The product, screen by screen

### 5.1 Onboarding
- **Login:** magic link (email), Google, Apple. An unauthenticated visit to `/app/*` redirects to `/login` and back after login.
- **Create or join:** join with a 6-character invite code, or create a team with name, country, class (`entry`, `development` or `professional`) and season label (for example `2026-27`). The creator becomes `manager`; joiners become `member`.
- **Season setup:** pick the ruleset, enter event dates (regional, optional national, optional world) and the **digital submission deadline** for the next event. A preview shows the generated milestones. "Build my season" creates events, milestones and template tasks in one transaction.
- **Invite:** shows the invite code with a share sheet, and an optional teacher email that creates a teacher invite.

### 5.2 Today (`/app/today`)
Answers "what should I do right now?" in one glance. Top to bottom: a countdown strip (days to the next event and to the digital deadline, red when 7 days or fewer), **my next three tasks** with tick boxes, **you're blocking** (other people's tasks waiting on mine), the weekly check-in prompt (Monday until submitted), warnings from the rules engine (overdue, overloaded, unowned milestone tasks, stale), and the unread chat count with the latest mention. Ticking a task updates the screen within 50 ms and persists.

### 5.3 Plan (`/app/plan`)
- **Timeline:** a horizontal Gantt (hand-drawn SVG) of milestones with buffers shaded, a today line, the critical path in the accent colour, and progress fill from tasks done. The manager can drag a milestone end date; dependents shift after a confirmation.
- **Board:** Kanban columns `todo · doing · blocked · done`, filters by milestone, owner and unassigned. Cards show title, owner, estimate, due date and thread count. Drag between columns. Realtime: another member's change appears within a second.
- **Workload:** a bar per member of open estimated hours for the next 14 days, an overload line at 6 hours per week per person, exam blackouts greyed out, an unassigned pile. Drag a task chip between bars to reassign.
- **Risks:** a risk register (title, impact 1 to 5, probability 1 to 5, score, response `avoid · mitigate · transfer · accept`, owner, status) plus system warnings with a "Turn into task" button.

### 5.4 Car (`/app/car`)
- **Versions:** list of car versions (name such as `v4-sidepod-b`, date, source, mass in grams, CFD drag if entered, best time in seconds, thumbnail rendered on import), a sparkline of best times, **New version** and **Compare**.
- **3D viewer:** see section 7.
- **Spec check:** inputs per rule with live pass or fail and penalty points; "Save scrutineering record" stores a dated set of checks for the selected version; a pre-event checklist (cars A and B, block with sticker, drawings, renders, spares).
- **Workshop:** a week calendar per machine (CNC, 3D printer, external supplier, defined by the manager); bookings; a **machining run log** (version, toolpath version, result, error text, fix text) that also creates a handbook page automatically.
- **Version detail:** the 3D viewer for that version with a "what's new" panel, editable data, decision and reason text, photos, linked machining runs and spec checks, and the version's chat thread.

### 5.5 Money (`/app/money`)
- **Sponsors:** Kanban `prospect · contacted · pledged · received`; each sponsor card has contact, amount, in-kind text and an **obligations** checklist (logo on car, pit display, Instagram post, thank-you letter, portfolio mention). Moving to `received` asks for amount and date and updates the fundraising bar.
- **Budget:** categories (registration, materials, machining, travel, accommodation, pit display, uniforms, other), planned versus actual, variance; a receipt photo creates an evidence row tagged `enterprise`. Fundraising bar: received versus target.

### 5.6 Portfolio (`/app/portfolio`)
- **Evidence:** a feed of photos, notes, decisions and files tagged to portfolio sections (`design_engineering`, `project_management`, `enterprise`) and sub-tags. Every design decision and machining run creates an evidence row automatically.
- **Checklist:** per portfolio, the page budget from the ruleset (for example at a World Final: Design and Engineering 11 pages, Project Management 7, Enterprise 12) and the judging criteria with "has evidence" computed from tags; missing items highlighted.
- **Exports:** PDF exports of the Gantt (A3 landscape), RACI matrix, risk register, budget table, status-report history, lessons learned and the AI-use log. Every export carries team name, season and generation date in the footer, and **never contains AI-generated text**.

### 5.7 Chat (`/app/chat`)
See section 8.

### 5.8 Team (`/app/team`)
Members with role badges, change role (manager only), remove member, regenerate invite code, pending teacher invites. **Handbook:** wiki pages in markdown, auto-pages from machining runs ("CNC: toolpath v3 failed, fix: …"), a "Lessons learned" template. **AI log:** every AI call with how it was used and who checked it, exportable.

### 5.9 Settings (`/app/settings`)
Profile, **exam blackouts** (date ranges that feed Workload and the planner), **quiet hours** (default 21:00 to 07:00 team-local, no push or email in that window), notification toggles, privacy policy link, and **Delete my account** (removes the user's rows, anonymises their messages to "Former member", deletes their files).

### 5.10 Marketing landing (`/`)
Sections in order: hero with the start-lights sequence and an example season timing board · the penalty numbers · the modules · a spec-check demo (same evaluator as the app; not built yet) · a 3D "newest addition" demo (not built yet) · the AI section with a mock AI-use log · sponsorship tiers · beta request form · footer with the disclaimer "Not affiliated with Formula 1 or STEM Racing". The beta form posts to `/api/beta` and stores email, team name, country and message. No mailing-list SDK.

---

## 6. The three engines (pure logic, unit tested)

### 6.1 Season planner (`src/lib/planner`)
Input: ruleset, class, event dates, digital deadline, team size, member blackouts. Output: milestones with start, due, buffer days and dependencies, plus template tasks with estimates and a default role. The Professional-class template counts backwards from the digital deadline **D**:

| Milestone | Due | Buffer | Depends on | Default owner |
|---|---|---|---|---|
| Digital submission | D | 0 | portfolios final, drawings, renders, CAD files | manager |
| Portfolios final (D&E, PM, Enterprise) | D−3 | 2 | portfolio draft | all |
| Portfolio draft | D−14 | 3 | testing complete | marketing, manager |
| Engineering drawings and renders | D−10 | 2 | CAD freeze | design |
| Testing complete (track or wind) | D−17 | 3 | cars finished | manufacturing |
| Cars finished (A and B) | D−24 | 4 | machining | manufacturing |
| Machining (CNC) | D−35 | 5 | CAD freeze, CNC booked | manufacturing |
| CNC booked | D−45 | 0 | none | manufacturing |
| CAD freeze | D−42 | 3 | CFD iterations | design |
| CFD iterations (3 or more versions) | D−56 | 4 | concept chosen | design |
| Concept chosen | D−70 | 2 | research | design |
| Sponsorship target 50 % | D−40 | 0 | sponsor pack | marketing |
| Sponsor pack and identity | D−75 | 3 | none | marketing |
| Project charter, RACI, risk register | D−80 | 0 | none | manager |
| Kick-off | D−84 | 0 | none | manager |

Rules: a season shorter than 84 days is compressed proportionally, never below 2 days per milestone, with a "compressed season" warning. Blackouts shift a member's task due dates, not milestones. The critical path is the longest dependency chain by duration. Fixtures: a 60-day season, a 120-day season, a blackout over machining.

### 6.2 Warnings (computed on read, no cron)
`overdue_task`, `unowned_milestone_task` (milestone due within 21 days with unassigned tasks), `stale_task` (no update for 7 days while doing), `overloaded_member` (more than 6 hours a week), `cnc_after_buffer` (booking starts after the machining milestone start plus buffer), `deadline_inside_buffer`, `no_checkin` (two missed weekly check-ins).

### 6.3 Spec rules and portfolio checklists
Rulesets are JSON files, one per competition and year: each rule has key, label, unit, min, max, penalty per unit, rounding and the source clause. The evaluator returns per-rule measured value, pass or fail, penalty and reason, plus a total. The first ruleset, `wf-2026`, currently carries: mass at least 48.0 g (−10 per gram), width 65 to 85 mm (−5 per mm), height at most 65 mm (−5 per mm), wheelbase 120 to 140 mm (−5 per mm), wheel diameter 28 to 32 mm (−2.5 per mm), wing span at least 50 mm (−2 per mm), plus boolean items (virtual cargo −25, halo modified −10, logo decal −5, team number −2). **These values were copied from the World Finals 2026 Technical Regulations V1 and must be re-verified by Alex against the current PDF before release (OPEN O3).**

Portfolio checklists are JSON too: sections, criteria and page budgets per portfolio. The project management criteria follow the official PM guide: charter, stakeholder register, scope and WBS, Gantt with critical path, resource plan, budget planned versus actual, RACI, communication plan, risk register, status reports, change log, lessons learned, peer assessment.

---

## 7. 3D car viewer and CAD import

Goal: show the latest car in the browser, on a phone, within 3 seconds on 4G, and make it obvious what changed since the previous version.

**Inputs in v1:** GLB or GLTF (preferred, from any CAD), STEP (converted in the browser in a Web Worker with `occt-import-js`, once per version, files over 40 MB rejected), STL and OBJ (loaded with three.js and normalised to GLB), and **Onshape direct** (OAuth; the app calls Onshape's export endpoint server-side, stores the GLB and remembers the reference so "Pull latest" creates a new version in one click). Autodesk Fusion via Autodesk Platform Services is deferred to after v1; Fusion users export STEP.

**Storage and processing:** files live in Supabase Storage under `models/{team}/{version}/`; a thumbnail is rendered client-side after first load; meshes over 300k triangles are simplified to a "lite" version that phones load by default; part names from the source are kept.

**"What's new" (version diff):** parts are matched by name, then by bounding-box similarity; classified as added, removed, changed or unchanged; stored per version pair. In the viewer, "Show what's new" tints added parts in the accent colour, changed parts amber, and ghosts removed parts from the previous version. The importer writes a one-line changelog that becomes the version's decision text and an evidence row.

**Viewer features:** orbit, zoom, pan, reset, front, side and top presets, auto-frame; a live bounding-box readout in millimetres with "Send to spec check"; an exploded-view slider; a single axis-aligned section plane; matcap or simple PBR shading; a frame budget of 60 ms on a 2022 mid-range Android; rendering pauses when not visible; a text summary for screen readers.

---

## 8. Team chat

- **Channels** per team (`#general`, `#design`, `#manufacturing`, `#marketing` by default; the manager can add, rename and archive).
- **Threads** attached to any task, car version, sponsor or milestone, shown both on the object and under "Threads" in chat.
- **Direct messages** 1:1 between members. Teachers have no chat at all in v1; they get the weekly digest.
- Messages support a markdown subset, up to 4 attachments (image, PDF or GLB, 25 MB each), mentions, reply-to, a fixed set of 8 emoji reactions, edit within 15 minutes, soft delete.
- **Slash actions:** `/task Title` creates a task and posts a card, `/version` links a car version, `/decision text` creates a decision evidence row.
- **@pitwall** in a message calls the AI assistant (rules question, catch-up, or a reply listing what it can do). Always logged.
- Realtime through Supabase (Postgres changes, presence, typing indicator), unread counts per channel, Web Push for mentions and DMs only within quiet hours rules, an offline composer that queues messages.
- Safety: report a message to the manager, manager can delete any message, rate limit of 20 messages per 10 seconds, messages older than the season kept read-only, account deletion anonymises the author. **Raw messages are never sent to an AI model.**

---

## 9. The AI race engineer

### 9.1 Principles (non-negotiable)
1. AI **coaches, warns, summarises and drafts internal notes**. It never produces text, CAD, graphics or scripts that go into a judged submission.
2. Every call is logged to `ai_log` before the response is shown.
3. Every AI output is visibly labelled "AI draft, review before use", asks "how did you use this?" (`used_as_is`, `edited`, `discarded`) and records who checked it.
4. Server-side only. Prompts are built from **structured data** (tasks, milestones, check-ins, version numbers, test data), never raw chat. For chat summaries the server first compacts messages to author role plus the first 200 characters, strips DMs, and sends only that.
5. A per-team daily budget of 60 calls with a friendly hard stop. Cost target: at most about US$0.05 per team per day.

### 9.2 Features, in build order
| # | Feature | Where | What it produces |
|---|---|---|---|
| A1 | Risk warnings, explained | Risks tab, Today | One sentence per warning on the consequence and a suggested task title |
| A2 | Status-report draft | Weekly, after 2 or more check-ins | A draft in the official status-report shape (done, in progress, planned, issues, questions), saved as a draft the team edits |
| A3 | Task breakdown | "Split this task" | 3 to 6 subtasks with estimates and a suggested role, never a person |
| A4 | Test-data summary | CSV upload on a version | Plain-language trend, best and worst, variance, one suggested next test (the chart is drawn from the data, not by the AI) |
| A5 | Portfolio gap review | Checklist tab | Missing or weak criteria and what evidence would satisfy each, never sample text |
| A6 | Rules Q&A | "Ask the rules" anywhere | An answer with a clause citation from the team's uploaded regulations PDF; refuses if the answer is not in that text |
| A7 | Chat catch-up | "Catch me up" in a channel | 3 to 6 bullets, mentions of me first, decisions and open questions |
| A8 | Workload suggestion | Workload tab | Suggested reassignments with reasons, applied only when the manager accepts |
| A9 | Sponsor email draft | Sponsor card | An email draft the team must edit, flagged as internal |

Structured output (schemas) for A1, A3, A5 and A8 so the UI renders data, not prose. Plain English at a 15-year-old reading level; Hebrew later. Provider: Anthropic through the Vercel AI SDK, cheapest current Claude Haiku-class model by default. Because users are minors: "You're talking to an AI" is shown on first use. The Gemini API is not used because its terms exclude apps likely used by under-18s.

### 9.3 Export firewall
Export code reads only from human-edited final status reports, risks, tasks, milestones, sponsors, budget items, check-ins and handbook pages. It never reads AI output. A unit test greps the export code to enforce this.

### 9.4 The AI-use log
Columns: date, tool and version, task or prompt, how the output was used or changed, how it was verified, member responsible. This matches the log format some countries already require inside portfolios, and it exports as PDF or CSV.

---

## 10. Data and privacy

Postgres on Supabase with row-level security on every table. Tables: users, teams, members, invites, events, milestones, tasks, checkins, status_reports, risks, car_versions, car_version_diffs, test_runs, machines, machine_bookings, machining_runs, spec_checks, sponsors, budget_items, evidence, handbook_pages, channels, channel_members, messages, reactions, channel_reads, notifications, reports, blackouts, ai_log, beta_requests.

The rule: a row is readable or writable only by members of that row's team, with manager-only writes where the spec says so and teachers read-only and denied on messages, channels and private check-in text.

**Personal data collected:** email, display name, optional avatar, team membership, and the work itself. Nothing else. No third-party analytics, no trackers, no ad pixels, no error-reporting SDK that would carry personal data. Server logs contain no personal data.

---

## 11. Design

**Brand (since 18 Sep 2026):** dark only, softer on the eyes. Deep navy `#0B0F17`, cards `#111622`, hairlines `#222B3B`, text `#E9EDF4`, muted `#8B95A7`, one accent blue `#5B8DEF` (as text `#8FB3FF`), cyan `#4FD1F9` only at the end of the brand gradient. Green `#3FCF8E` for pass and done, amber `#F2B84B` for warnings, red `#F0564A` for penalties and overdue. Radius 14 px base; cards and product windows 24 px; pill buttons on the public site. Fonts: **Geist Sans** for UI and body, **Saira Bold** for display lines (sentence case, tight tracking), **Geist Mono** for every number, code, timestamp and label.

**Voice:** write like a teammate. One line per section on the public site; the product screens do the explaining. Buttons say what happens ("Build my season", "Save scrutineering record"). No exclamation marks. No emoji. Every user-facing string lives in `src/messages/en.json`.

**Never name the competition or the motorsport in the product** (landing page, app, emails). Say "school racing teams", "your season", "scrutineering", "the digital deadline". The product is independent and unaffiliated; a unit test fails the build if a string names them.

**Logo:** the pit board mark (a pit board on its pole, two message slots, 32-unit grid) in blue, with lockups in Saira Bold. Files in `public/brand`.

**Motion:** the `motion` library for reveals, staggers, hover lifts, layout moves and counters; a canvas wind-tunnel flow behind the hero; everything off under reduced motion.

**Templates:** the app is built on shadcn/ui components (inset sidebar, cards, dialogs); the public site on the same primitives. Where the old bespoke rules in `docs/DESIGN.md` sections 3 to 5 and 7 conflict with this, this wins. The living direction doc is `docs/DIRECTION.md`.

**Landing page (current, modelled on Alex's reference recording):** an intro splash with the wordmark; a slim uppercase nav; a full-viewport black hero card with a blue ribbon of light, "LESS CHASING. MORE MAKING." and one pill button, which shrinks away as you scroll; then rounded panels overlapping one another: Today (the live screen in a product window), Plan (the planner and four light cards with a blue hover fill), Car (versions and spec check side by side), a white statement panel for the AI stance with a two-colour sentence, Free for teams as an editorial list, the beta form over the ribbon, and a footer ending on the wordmark as wide as the page. One line of copy per panel; the product does the explaining.

**Workspace (current, a modern app surface):** Inter for everything you read and JetBrains Mono for every number; 12 px radius; a sidebar on the dark canvas with the content in an inset rounded panel; one command menu on ⌘K with `g` jumps. Sections are soft panels with whitespace between them, rows lift on hover and nothing is split by a rule; grids survive only inside charts and calendars. Today opens with four counts of what still needs doing, then my next three tasks, who I am holding up and what is off track. Plan has a dated timeline with a today line, hatched buffers, critical path, connectors and a capacity row; a board you drag cards across; workload as task blocks; a risk matrix. Car has trend charts, a dimensioned drawing and a readable workshop week. Money has the fundraising bar, a draggable pipeline and planned against actual. Portfolio has an evidence heat strip, a coverage map and None / Thin / Solid per criterion with page budgets. One example season feeds every screen through a client store; the tickets add persistence.

---

## 12. Rules any work must respect

1. **Never guess features.** Build to the acceptance criteria in `docs/SPEC.md`. If a criterion is ambiguous, ask one precise question.
2. **Ticket order.** Work follows the ticket list in section 14; a ticket does not start before its dependencies are finished. One ticket per branch.
3. **Definition of done:** acceptance criteria pass; `pnpm typecheck && pnpm lint && pnpm test` pass; no console errors in the browser; works at 390 px and 1280 px wide; dark theme.
4. **AI never writes submitted work.** Outputs are labelled drafts, every call is logged, nothing AI-generated flows into an export.
5. **Minors use this product.** No analytics SDKs, trackers or ad pixels; collect only the data in section 10; never send raw chat to an AI model.
6. **Security defaults.** All data access goes through Supabase with row-level security. The browser never holds an AI key; AI calls go through server route handlers.
7. **Keep it fast.** Task tick, chat send and board drag are optimistic and feel instant. The 3D viewer loads lazily and never blocks a page.
8. **Fixed stack, no substitutions** (section 13). New dependencies need Alex's approval.
9. **Design rules:** tokens only, no Tailwind default palette colours, no emoji, no placeholder illustrations, copy rules above. A unit test fails the build on palette classes and emoji.
10. **Record decisions.** Anything the spec did not cover is appended to `docs/DECISIONS.md` with the date and the reason.

---

## 13. Tech stack and repository

**Stack (fixed):** Next.js 15 (App Router, TypeScript, `src/` directory), React 19, pnpm, Tailwind CSS 4 with the brand tokens as CSS variables, shadcn/ui components (vendored), Supabase (Postgres, Auth with magic link plus Google and Apple, Storage, Realtime; local development through the Supabase CLI and Docker), Drizzle ORM with migrations as SQL files in `supabase/migrations`, TanStack Query for server state, Zustand for small client state, three.js with React Three Fiber and drei for 3D, `occt-import-js` in a Web Worker for STEP, hand-drawn SVG for charts and the Gantt, `@react-pdf/renderer` for exports, the Vercel AI SDK with the Anthropic provider, Vitest and Testing Library for unit tests, Playwright for five smoke flows, hosting on Vercel with Supabase cloud in an EU region.

**Repository layout:**
```
src/app/(marketing)/           landing page, privacy, terms
src/app/(app)/app/...          the product (auth required)
src/app/api/ai/*               AI route handlers (server only)
src/app/api/export/*           PDF export route handlers
src/components/ui/*            shadcn primitives (vendored)
src/components/marketing/*     landing page sections, screens, visuals
src/components/shell/*         app sidebar, bottom bar, team switcher
src/components/<feature>/*     feature components (plan, board, car, money, portfolio, chat, ai)
src/lib/db/*                   Drizzle schema, RLS policies, queries, tests
src/lib/planner/*              season planner logic
src/lib/spec/*                 rulesets and evaluator
src/lib/cad/*                  loaders, STEP worker, version diff
src/messages/en.json           every user-facing string
supabase/migrations/*          SQL, including RLS policies and functions
docs/                          SPEC.md, DESIGN.md, DECISIONS.md, reference/
```

**Commands:** `pnpm dev`, `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm e2e`, `pnpm supabase:start`, `pnpm supabase:reset`, `pnpm db:generate`.

**Notable implementation decisions so far:** server code queries through Drizzle inside a transaction that adopts the signed-in user's identity, so every RLS policy applies to server queries exactly as it does to client ones; team creation and joining are database functions so the team and membership rows land together; invite codes are six characters from an alphabet without 0, O, 1 and I; sign-in emails use a token hash so a link opened on another device still works; the active team is a cookie validated against memberships on every request; the country list comes from the browser's locale data rather than a hand-kept list.

---

## 14. Status today and the roadmap

### Built (branches, in merge order, none merged to `main` yet)
1. `claude/t1-scaffold`: **T1** repo scaffold, tokens, fonts, base layout with sidebar and bottom bar.
2. `claude/t2-auth-teams`: **T2** Supabase auth (magic link, OAuth callback), users, teams, members and invites with row-level security, login, create-or-join onboarding, invite screen, team switching, sign-out. Verified against a local Postgres with an RLS test suite (40 unit tests in the repo). The email round trip still has to be run on Alex's machine with Docker.
3. `claude/templates-shadcn`: the shadcn/ui app shell, the Launch UI landing page, **T37** beta request form (validated, rate limited, stored in `beta_requests`), and a first editorial design pass.
4. `claude/landing-heat`: the current media-first landing page described in section 11.

Playwright: 6 flows pass in the sandbox, 6 more skip themselves until a local Supabase is running.

### Not built yet, in ticket order
- **Milestone A, foundation:** T3 planner logic and templates with unit tests · T4 season setup screen with events, milestones and tasks tables · T5 Today with the optimistic task tick.
- **Milestone B, plan and team:** T6 board with realtime and drag · T7 timeline Gantt with drag and dependents · T8 workload and blackouts · T9 warnings engine and risk register · T10 weekly check-in · T11 team screen, roles, teacher invite, settings with account deletion.
- **Milestone C, chat:** T12 channels, messages, realtime, unread, mentions, reactions, attachments · T13 threads, slash actions, DMs, report and delete, web push with quiet hours.
- **Milestone D, car:** T14 spec rulesets and evaluator with the Spec check tab · T15 versions and the upload pipeline · T16 3D viewer with measurement to spec check · T17 STEP conversion worker · T18 version diff and "what's new" · T19 Onshape connect and pull latest · T20 workshop, bookings and machining runs.
- **Milestone E, money, portfolio, exports:** T21 sponsors and budget · T22 evidence feed and checklists · T23 PDF exports with the export firewall test · T24 handbook wiki.
- **Milestone F, AI:** T25 plumbing, log, budget, labels · T26 to T35 the nine features and the `@pitwall` router.
- **Milestone G, launch:** T36 remaining pieces of the landing page (spec-check demo, 3D demo, Lighthouse score of 85 or more on mobile) · T38 PWA manifest, offline composer, icons · T39 privacy and terms pages, age gate text, data deletion verified end to end.
- **After v1:** Fusion through Autodesk APS, a native wrapper, an organiser multi-team dashboard, a Hebrew UI.

---

## 15. Open decisions (Alex's to make)

| # | Question | Blocks | Notes |
|---|---|---|---|
| O1 | Final product name and domain | branding, marketing page | "Pit Wall" is the working name. Must not contain "F1" or "STEM Racing". Candidates discussed: RaceDoc (Alex's lean; `.app` recommended over `.ai`), Formation Lap (assistant's recommendation). Renaming is one strings file plus the icon. |
| O2 | Where the database lives | T2 cloud setup | Supabase cloud in EU-West is recommended; Alex has a Hetzner server, and self-hosting Supabase there is possible but adds operations work. |
| O3 | Which rulesets ship first, and re-verify every penalty value against the current World Finals 2026 regulations PDF | T14 | Values in section 6.3 are unverified copies. |
| O4 | Contact email for the beta form | T21 | |
| O5 | Who holds the Apple and Google developer accounts | nothing in v1 | Google sign-in also needs a Google Cloud OAuth client. |
| Palette | Yellow brand, or the orange-on-warm-black alternative | landing page | Both screenshotted; a token swap either way. |
| Local check | Run the T2 sign-in flow locally | T2 sign-off | `pnpm supabase:start`, copy `.env.example` to `.env.local`, `pnpm supabase:reset`, `pnpm e2e`. |

---

## 16. Glossary

- **STEM Racing:** the school competition formerly called F1 in Schools. Teams of 3 to 6 students design, make and race a CO2-powered model car and are judged on portfolios, presentations and the car itself.
- **Classes:** `entry`, `development`, `professional`. Rules and page budgets differ by class and by competition level (regional, national, world).
- **Digital submission:** the deadline for uploading portfolios, drawings, renders and CAD files before an event. Late submission costs points.
- **Scrutineering:** the officials' check of the car against the technical regulations, with penalty points per gram or millimetre out of spec.
- **Portfolios:** Design and Engineering (D&E), Project Management (PM) and Enterprise. Page budgets are set by the ruleset.
- **Pit display:** the team's stand at the event, where sponsors and partners are shown.
- **CAD, CFD, CNC:** computer-aided design (Fusion, Onshape, SolidWorks, FreeCAD), computational fluid dynamics (the drag numbers teams enter per version; Pit Wall does not simulate), and the machining of the car body from a block.
- **Buffer:** slack days built into a milestone before the next dependent one; the planner warns when today passes the due date minus the buffer.
- **Critical path:** the longest chain of dependent milestones; slipping any of them slips the deadline.
- **Check-in:** each member's weekly three-part note (done, doing, stuck), which feeds the status-report draft.
- **RACI:** the responsible, accountable, consulted, informed matrix that judges expect in the PM portfolio.
- **AI-use log:** the dated record of every AI interaction, how the output was used and who verified it.
