# SubOne — Product Specification

Version 1.0 · 16 Sep 2026 · Owner: Alex
Status: **ready to build**. Sections marked `OPEN` need Alex's answer before that ticket starts; everything else is decided.

---

## 0. Open questions (answer before the related ticket)

| # | Question | Blocks |
|---|---|---|
| O1 | Final product name and domain. **Name answered 23 Sep 2026: SubOne** (it was "Pit Wall"; see DECISIONS). The domain is still open. Must not contain "F1" or "STEM Racing". | T1 (branding), marketing page |
| O2 | Supabase region (EU-West recommended; Israel is served fine from there). | T2 |
| O3 | Which competition rulesets to ship first: World Finals 2026 + Israel national? UK? US? (Each is a JSON file, see §7.4.) | T14 |
| O4 | Contact email for the beta CTA. | T21 |
| O5 | Who holds the Apple/Google developer accounts (only needed for the later native wrapper, not v1). | none for v1 |

---

## 1. What we are building, in one paragraph

SubOne is a **web app** (installable as a PWA, phone-first, works on laptops) where a STEM Racing team of 3–6 students plus a teacher runs their whole season: a season plan generated backwards from the competition date, a task board with owners and workload, a 3D viewer that shows the latest version of the car imported straight from CAD with the newest parts highlighted, a spec checker against the year's technical regulations, a workshop log, sponsors and budget, evidence collection that exports to judge-ready PDF pages, team chat with threads on tasks and car versions, and an AI race engineer that coaches, warns and summarises but never writes submitted work. A marketing landing page at `/` explains this and collects beta requests.

**Not in v1:** native iOS/Android apps, multi-team organiser dashboards, payments, public team pages, video calls, CFD simulation of any kind.

---

## 2. Users and roles

| Role | Who | Can |
|---|---|---|
| `manager` | Team manager (student) | Everything a member can, plus edit milestones/dates, manage members and roles, export, connect CAD, delete team |
| `member` | Design engineer, manufacturing engineer, marketing lead, others | Read/write tasks, car, money, portfolio, chat; edit own settings |
| `teacher` | Supervising adult | Read-only on Plan, Board, Car, Money, Portfolio; read AI log; **cannot** read chat or private check-in text; receives weekly digest |

A user can belong to several teams (e.g. teacher of three teams). Active team is chosen in the top bar.

---

## 3. Information architecture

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

Navigation: on ≥1024px a left rail (icons + labels); on phones a 5-item bottom bar: **Today · Plan · Car · Chat · More** (More = Money, Portfolio, Team, Settings). Chat gets a bottom slot on phones because it is the highest-frequency screen after Today.

---

## 4. Screens and acceptance criteria

Each screen lists: purpose · contents · actions · acceptance criteria (AC). ACs are testable; Playwright covers the ones marked `E2E`.

### 4.1 Onboarding

**Login** — magic link (Supabase), Google, Apple. AC: unauthenticated `/app/*` redirects to `/login` and back after login. `E2E`

**Create or join** — join with 6-char invite code, or create: team name, country (ISO), class (`entry|development|professional`), season label (e.g. `2026-27`). AC: joining a code adds a `members` row with role `member`; creator gets `manager`. `E2E`

**Season setup** — pick the ruleset (from §7.4 list), enter event dates: regional, national (optional), world (optional), and the **digital submission deadline** for the next event. Show a preview of generated milestones (see §7.1). AC: clicking "Build my season" creates `events`, `milestones` and template `tasks` in one transaction.

**Invite** — shows invite code, share sheet (Web Share API with clipboard fallback), optional teacher email → creates `invites` row with role `teacher`.

### 4.2 Today (`/app/today`)

Purpose: answer "what should I do right now?" in one glance.

Contents, top to bottom:
1. **Countdown strip**: days to next event and to digital deadline (tabular mono, red when ≤ 7 days).
2. **My next 3 tasks** (open tasks assigned to me, ordered by due then priority), each with tick box.
3. **You're blocking** — tasks assigned to others whose `blocked_by` includes one of my open tasks.
4. **Weekly check-in prompt** (visible from Monday until submitted that ISO week).
5. **Warnings** (from §7.3 rules engine and, later, §9 AI): overdue, overloaded, unowned milestone tasks, stale > 7 days.
6. **Unread chat** count with the latest mention.

AC: ticking a task updates the UI within 50 ms (optimistic) and persists; the ticked task disappears from the list and the next one appears. `E2E`
AC: countdown uses the team's timezone (stored on team) and the event's `digital_deadline_at`.

### 4.3 Plan (`/app/plan`)

**Timeline tab** — horizontal Gantt (SVG) of milestones: bars, buffers shaded, today line, critical path in accent, progress fill = tasks done/total. Manager can drag a milestone end date; dependents shift with a confirmation dialog. AC: dragging updates `milestones.due` and shifts dependents by the same delta when confirmed.

**Board tab** — Kanban columns `todo · doing · blocked · done`; filters by milestone, owner, unassigned. Card: title, owner avatar, estimate (min), due, thread icon with count. Drag between columns; assign from card. Realtime: another member's change appears within 1 s. AC: `E2E` drag todo→doing persists; second browser sees it.

**Workload tab** — bar per member of open estimated hours for the next 14 days; overload line at 6 h/week/person (constant, configurable per team later); exam blackouts (§4.10) greyed on the bar; unassigned pile. Drag a task chip from one bar to another to reassign.

**Risks tab** — risk register table: title, impact 1–5, probability 1–5, score, response (`avoid|mitigate|transfer|accept`), owner, status. Plus **system warnings** list from §7.3 with a "Turn into task" button. AC: warnings are computed server-side on read (no cron) and match the fixtures in `src/lib/planner/__tests__`.

### 4.4 Car (`/app/car`)

**Versions tab** — list of `car_versions`: name (e.g. `v4-sidepod-b`), date, source (`upload|onshape|fusion-export`), mass_g, cfd_drag (number, optional), best_time_s, thumbnail (rendered from the model on import). Sparkline of `best_time_s` across versions. Buttons: **New version** (opens import, §5), **Compare** (select two).

**3D viewer tab** — full §5.

**Spec check tab** — full §7.4. Inputs per rule; live pass/fail and penalty points; "Save scrutineering record" stores a dated `spec_checks` set for the selected version; pre-event checklist (cars A/B, block with sticker, drawings, renders, spares).

**Workshop tab** — week calendar per machine (`machines` table: CNC, 3D printer, external supplier; manager-defined); booking creates `machine_bookings`; **machining run log**: version, toolpath version, result (`ok|failed`), error text, fix text → also creates a handbook entry automatically.

**Version detail (`/app/car/v/[id]`)** — 3D viewer for this version with "what's new" panel (§5.4), data fields editable, decision + reason text, photos, linked machining runs and spec checks, and the version's **chat thread** (§8).

### 4.5 Money (`/app/money`)

**Sponsors tab** — Kanban `prospect · contacted · pledged · received`; sponsor card: name, contact, amount, in-kind text, **obligations** checklist (logo on car, pit display, Instagram post, thank-you letter, portfolio mention) with done state. AC: moving to `received` prompts for amount and date and updates the fundraising bar.

**Budget tab** — categories (registration, materials, machining, travel, accommodation, pit display, uniforms, other), planned vs actual, variance; receipt photo → creates `evidence` tagged `enterprise`. Fundraising bar: `sum(received)` vs `target`.

### 4.6 Portfolio (`/app/portfolio`)

**Evidence tab** — feed of `evidence` (photo, note, decision, file) with tags to sections: `design_engineering | project_management | enterprise`; sub-tags per §7.5 checklist. Add from camera/file/note; every design decision and machining run auto-creates an evidence row.

**Checklist tab** — per portfolio: page budget (from ruleset: e.g. D&E 11, PM 7, Enterprise 12 at World Finals), judging criteria list with `has evidence` computed from tags; missing items highlighted.

**Exports tab** — buttons that call `/api/export/*` returning PDF: Gantt (A3 landscape), RACI matrix, risk register, budget table, status-report history (from check-ins), lessons learned (from handbook), AI-use log (§9.6). AC: each export renders with team name, season, and generation date in the footer; no AI-generated text is ever included (§9.5).

### 4.7 Chat (`/app/chat`) — full §8.

### 4.8 Team (`/app/team`)

Members list with role badges; change role (manager only); remove member; regenerate invite code; pending teacher invites. **Handbook** (`/app/team/handbook`): wiki pages with markdown, auto-pages from machining runs ("CNC: toolpath v3 failed — fix: …"), "Lessons learned" page template. **AI log** (`/app/team/ai-log`): §9.6.

### 4.9 Settings (`/app/settings`)

Profile (display name, avatar), **exam blackouts** (date ranges, reason) that feed Workload and the planner, **quiet hours** (default 21:00–07:00 team-local, no push/email in that window), notification toggles, privacy policy link, **Delete my account** (removes user rows, anonymises their messages to "Former member", deletes their files).

### 4.10 Marketing landing (`/`)

Build from `docs/reference/landing-prototype.html`, ported to React components with the same content and behaviour, plus:
- Replace the hero's static gantry with the same lights sequence implemented in GSAP timeline (respect `prefers-reduced-motion`).
- Add a **live 3D hero element** (§5.6): an example car model (`public/models/example-car.glb`, to be supplied by Alex; until then a placeholder low-poly car generated procedurally in code — clearly a placeholder) that rotates slowly and reacts to pointer.
- Sections in this order: hero + timing board · penalty numbers · modules grid · spec-check demo (client-only, same evaluator as the app) · 3D "newest addition" demo (§5.6) · chat + AI section with the mock log · sponsorship · beta CTA · footer with disclaimer.
- Beta CTA posts to `/api/beta` → inserts `beta_requests` (email, team name, country, message). No mailing list SDK.
AC: Lighthouse performance ≥ 85 on mobile with the 3D element lazy-loaded; LCP element is the headline, not the canvas.

---

## 5. 3D car viewer and CAD import

### 5.1 Goal
Show the **latest car** in the browser, on a phone, within 3 seconds on 4G, and make it obvious **what changed** since the previous version. Teams import from whatever CAD they use.

### 5.2 Supported inputs (v1)
| Source | Format | How |
|---|---|---|
| Any CAD (Fusion, Onshape, SolidWorks, FreeCAD) | **GLB/GLTF** (preferred) | File upload. Fusion: export via "Export → GLB"? Fusion has no direct GLB — instruct: export **STEP** or **OBJ**; Onshape: right-click part studio → Export → GLTF. |
| Any CAD | **STEP (.step/.stp)** | Upload; converted **in a Web Worker** using `occt-import-js` (OpenCascade WASM) to a mesh, then serialised to GLB and stored, so conversion happens once per version. Files > 40 MB are rejected with a message to export a lighter STEP or an OBJ. |
| Any CAD / slicer | **STL, OBJ** | Upload; three.js loaders; stored as-is plus generated GLB. |
| **Onshape** | Direct | "Connect Onshape" (OAuth 2.0, `OnshapeDocument` scope). User picks document → workspace/version → element. App calls the Onshape **export GLTF** endpoint server-side, stores the GLB, and records `onshape_ref` so **"Pull latest"** creates a new `car_version` in one click. This is the "import straight from other apps" path for v1. |
| Autodesk Fusion via APS | Deferred | Autodesk Platform Services Model Derivative can translate F3D/STEP → glTF server-side. Requires an APS app and per-file translation credits. Ticket T31 (post-v1). Until then Fusion users export STEP. |

### 5.3 Storage and processing
- Upload goes to Supabase Storage bucket `models/{team_id}/{version_id}/source.{ext}`; the normalised mesh is `model.glb`; a thumbnail `thumb.webp` is rendered client-side after first load and uploaded.
- Conversion (STEP→GLB) runs in the uploader's browser in a worker with a progress bar; on failure, the version is saved with `model_status = 'failed'` and the source file kept so it can be retried.
- Meshes are simplified for phones: if triangle count > 300k, run `meshoptimizer` simplification to ≤ 150k and store both `model.glb` (full) and `model-lite.glb`; phones load lite by default.
- Parts: keep the scene graph node names from the source (STEP/GLTF preserve part names; STL does not — single part).

### 5.4 "What's new" (version diff)
When a new version is imported and a previous version exists:
1. Match parts by **name** first, then by bounding-box similarity (centre within 2 mm and volume within 5 %) for unnamed parts.
2. Classify: `added` (in new only), `removed` (old only), `changed` (name matched, bounding box or triangle count differs by > 1 %), `unchanged`.
3. Store the result in `car_version_diffs`.
4. In the viewer: toggle **"Show what's new"** → added parts tinted accent, changed parts tinted amber, removed parts ghosted from the previous version at 25 % opacity; a side panel lists them with checkboxes to isolate. The importer is asked to write a one-line changelog ("Sidepod B: narrower inlet, −0.4 g") which becomes the version's decision text and an evidence row.

### 5.5 Viewer features (v1)
- Orbit/zoom/pan (drei `OrbitControls`), reset view, front/side/top presets, auto-frame on load.
- Measurement readout: bounding box **length × width × height in mm** shown live; **"Send to spec check"** prefills width and height.
- Exploded view slider (translate parts away from centroid).
- Section plane (single, axis-aligned) for looking inside the cargo chamber.
- Display: matcap or simple PBR with a neutral studio environment; background uses `--bg`; no fancy post-processing.
- Performance budget: ≤ 60 ms frame time on a 2022 mid-range Android; canvas pauses rendering when not visible.
- Accessibility: viewer has a text summary (part count, dimensions, version name) for screen readers.

### 5.6 Marketing-page 3D demo
Same viewer component in read-only mode with two bundled example versions (`example-v3.glb`, `example-v4.glb`) and the "what's new" toggle pre-enabled, so visitors see a sidepod light up as "new". Lazy-loaded below the fold; falls back to a static WebP if WebGL is unavailable.

---

## 6. Season planner (pure logic, `src/lib/planner`)

Input: ruleset id, class, event dates, digital deadline, team size, member blackouts.
Output: milestones with `start`, `due`, `buffer_days`, `depends_on`, and template tasks with estimates and default role.

Template (Professional class, backwards from digital deadline **D**; adjust per ruleset JSON):

| Milestone | Due | Buffer | Depends on | Default owner role |
|---|---|---|---|---|
| Digital submission | D | 0 | portfolio final, drawings, renders, CAD files | manager |
| Portfolios final (D&E, PM, Enterprise) | D−3 | 2 | portfolio draft | all |
| Portfolio draft | D−14 | 3 | testing complete | marketing, manager |
| Engineering drawings + renders | D−10 | 2 | CAD freeze | design |
| Testing complete (track/wind) | D−17 | 3 | cars finished | manufacturing |
| Cars finished (A and B) | D−24 | 4 | machining | manufacturing |
| Machining (CNC) | D−35 | 5 | CAD freeze, CNC booked | manufacturing |
| CNC booked | D−45 | 0 | — | manufacturing |
| CAD freeze | D−42 | 3 | CFD iterations | design |
| CFD iterations (≥ 3 versions) | D−56 | 4 | concept chosen | design |
| Concept chosen | D−70 | 2 | research | design |
| Sponsorship target 50 % | D−40 | 0 | sponsor pack | marketing |
| Sponsor pack + identity | D−75 | 3 | — | marketing |
| Project charter + RACI + risk register | D−80 | 0 | — | manager |
| Kick-off | D−84 | 0 | — | manager |

Rules: if the season is shorter than 84 days, compress proportionally but never below 2 days per milestone and warn ("compressed season"). Blackouts shift a member's task due dates only, not milestones. Critical path = longest dependency chain by duration. All of this has unit tests with fixtures (`60-day season`, `120-day season`, `blackout over machining`).

---

## 7. Rules engine and rulesets

### 7.1 Milestone templates — in `src/lib/planner/templates/{ruleset}.json`.
### 7.2 Warnings (computed on read, `src/lib/planner/warnings.ts`)
- `overdue_task`, `unowned_milestone_task` (milestone due ≤ 21 days with unassigned tasks), `stale_task` (no update 7 days while `doing`), `overloaded_member` (> 6 h/week), `cnc_after_buffer` (booking start > machining milestone start + buffer), `deadline_inside_buffer` (today > due − buffer for any incomplete milestone), `no_checkin` (member missed 2 weekly check-ins).
### 7.3 Spec rules — `src/lib/spec/rulesets/{id}.json`. Each rule: `key, label, unit, min, max, penalty_per_unit, rounding ('ceil_0.1')`, `source_clause`. Evaluator returns per-rule `{measured, pass, penalty, reason}` and a total. Ship `wf-2026` with: mass ≥ 48.0 g (−10/g), width 65–85 mm (−5/mm), height ≤ 65 mm (−5/mm), wheelbase 120–140 mm (−5/mm), wheel diameter 28–32 mm (−2.5/mm), wing span ≥ 50 mm (−2/mm), plus boolean items (virtual cargo −25, halo modified −10, logo decal −5, team number −2). **Values are copied from the WF26 Technical Regulations V1 and must be re-verified by Alex against the current PDF before release (O3).**
### 7.4 Portfolio checklists — `src/lib/portfolio/checklists/{id}.json`: sections and criteria per portfolio, page budgets. PM portfolio criteria from the official PM guide: charter, stakeholder register, scope/WBS, Gantt with critical path, resource plan, budget planned vs actual, RACI, communication plan, risk register, status reports, change log, lessons learned, peer assessment.

---

## 8. Team chat

### 8.1 Model
- **Channels** per team: default `#general`, `#design`, `#manufacturing`, `#marketing`; manager can add/rename/archive.
- **Threads** attached to any `task`, `car_version`, `sponsor`, `milestone` (one thread each, created lazily). These appear both on the object and in `/app/chat` under "Threads".
- **Direct messages** between members (1:1 only in v1). Teachers cannot see DMs or channels; teachers have no chat at all in v1 (they get the digest).
- Message: text (markdown subset: bold, italic, code, links, lists), up to 4 attachments (image/pdf/glb ≤ 25 MB each, stored in `chat/{team_id}/…`), `@mentions`, reply-to, emoji reactions (fixed set of 8), edit within 15 min, delete own (soft delete, "message removed").
- **Slash actions** in the composer: `/task Title` creates a task in the current object's milestone and posts a card; `/version` links a car version; `/decision text` creates an evidence row of type decision.
- **@subone** mention triggers the AI assistant in that channel/thread (§9.3) and is always logged.

### 8.2 Realtime and delivery
- Supabase Realtime: Postgres changes on `messages` filtered by `team_id`; presence for "online" dots; typing indicator via Broadcast (throttled 2 s).
- Unread counts per channel stored in `channel_reads (user_id, channel_id, last_read_at)`.
- Push notifications via Web Push (PWA) for mentions and DMs only, respecting quiet hours; everything else is badge-only.
- Offline: composer queues messages in IndexedDB and sends on reconnect with a "sending…" state.

### 8.3 Safety
- Report message → `reports` row visible to manager; manager can delete any message.
- Rate limit: 20 messages / 10 s per user.
- Retention: messages older than the season are kept read-only in the archive; account deletion anonymises author.
- Messages are **never** sent to the AI model raw. §9 explains what is.

### 8.4 AC
- `E2E`: two browsers in the same channel; message appears in < 1 s; mention creates a notification row; thread count on a task card increments.
- Composer keyboard: Enter sends, Shift+Enter newline; on phones the send button is thumb-reachable.

---

## 9. AI implementation ("race engineer")

### 9.1 Principles (non-negotiable)
1. AI **coaches, warns, summarises, and drafts internal notes**. It never produces text, CAD, graphics or scripts that go into a judged submission.
2. Every call is logged to `ai_log` before the response is shown.
3. Every AI output is visibly labelled `AI draft — review before use`, has a "how did you use this?" prompt (`used_as_is | edited | discarded`) and a "checked by" field.
4. Server-side only (`app/api/ai/*`); prompts are built from **structured data** (tasks, milestones, check-ins, version numbers, test data), not raw chat text. For chat summaries, the server first compacts messages to `author role + first 200 chars`, strips DMs, and sends only that.
5. Per-team daily budget: 60 calls/day default; hard stop with a friendly message. Cost target ≤ US$0.05 per team per day.

### 9.2 Features (build in this order — each is a ticket)
| # | Feature | Trigger | Input (server-built) | Output | Model |
|---|---|---|---|---|---|
| A1 | **Risk warnings, explained** | Plan → Risks tab, and Today warnings | Warning list from §7.2 + milestone context | One sentence per warning explaining consequence and a suggested task title | small |
| A2 | **Status-report draft** | Weekly, after ≥ 2 check-ins | Check-ins (done/doing/stuck), tasks closed this week, milestones due in 14 days | Draft in the official status-report shape: done · in progress · planned · issues · questions. Saved as a `status_reports` row marked draft | small |
| A3 | **Task breakdown** | "Split this task" on any task | Task title, milestone, ruleset, team roles, estimate | 3–6 subtasks with estimates and suggested role (never a person) | small |
| A4 | **Test-data summary** | Upload CSV in Version detail (columns: run, time_s, notes) | Parsed rows + version names | Plain-language trend, best/worst, variance, one suggested next test. Charted client-side from the data, not by the AI | small |
| A5 | **Portfolio gap review** | Portfolio → Checklist → "Review" | Checklist criteria + which have evidence + evidence titles | List of missing/weak criteria with what evidence would satisfy each. **Never** sample text | mid |
| A6 | **Rules Q&A** | "Ask the rules" anywhere | Question + the ruleset JSON + clause text chunks (retrieval over the regs text the team uploaded as PDF, chunked and embedded) | Answer with clause citation; refuses if not in the provided text | mid |
| A7 | **Chat catch-up** | "Catch me up" in a channel | Compacted messages since `last_read_at` | 3–6 bullets, mentions of me first, decisions and open questions | small |
| A8 | **Workload suggestion** | Workload tab | Members, open tasks with estimates, blackouts | Suggested reassignments with reasons; applied only when the manager accepts | small |
| A9 | **Sponsor email draft** | Sponsor card | Sponsor name/type, team facts, what we offer | Email draft the team must edit (flagged as internal, not a submission) | small |

`@subone` in chat routes to A6 if the message contains a question about rules, A7 if it says "catch up", otherwise replies with what it can do.

### 9.3 Prompting
- System prompt per feature in `src/lib/ai/prompts/*.ts`, with the principle list from §9.1 embedded verbatim, the team's class and ruleset, and the instruction to answer in plain English (Hebrew later) at a 15-year-old reading level.
- Use the AI SDK's structured output (Zod schema) for A1, A3, A5, A8 so the UI renders data, not prose.
- Temperature 0.2 for everything except A9 (0.6).

### 9.4 `ai_log` table
`id, team_id, user_id, feature, model, prompt_summary (≤ 300 chars, generated by us, not the model), input_hash, output_text, tokens_in, tokens_out, cost_usd, how_used, checked_by, created_at`. Export as PDF/CSV in the Australian "AI Assistance and Verification Log" column order: date, tool+version, task/prompt, how output was used or changed, how verified, member responsible.

### 9.5 Export firewall
Export route handlers read only from `status_reports` rows marked `final` (a human edited and marked them), `risks`, `tasks`, `milestones`, `sponsors`, `budget_items`, `checkins`, `handbook_pages`. They never read `ai_log.output_text`. Enforced by a unit test that greps export code for `ai_log`.

### 9.6 Provider
Anthropic via Vercel AI SDK. Because users are minors: show "You're talking to an AI" on first use, keep the safeguards above, and document compliance per the provider's minor-serving guidance. Do not use the Gemini API (its terms exclude apps likely used by under-18s).

---

## 10. Data model (Postgres, RLS on every table)

```
users(id, email, display_name, avatar_url, created_at)
teams(id, name, country, class, season_label, timezone, invite_code, ruleset_id, fundraising_target, created_at)
members(team_id, user_id, role, joined_at)  PK(team_id,user_id)
invites(id, team_id, email, role, token, accepted_at)
events(id, team_id, kind regional|national|world, name, date, digital_deadline_at)
milestones(id, team_id, event_id, title, start, due, buffer_days, depends_on uuid[], source template|custom, sort)
tasks(id, team_id, milestone_id, title, description, owner_id, status, estimate_min, priority, due, blocked_by uuid[], created_by, updated_at)
checkins(id, team_id, user_id, iso_week, done, doing, stuck, created_at)
status_reports(id, team_id, iso_week, body_json, state draft|final, edited_by, ai_log_id)
risks(id, team_id, title, impact, probability, response, owner_id, status, notes)
car_versions(id, team_id, name, source, source_path, model_path, model_lite_path, thumb_path, model_status, part_count, bbox_mm jsonb, mass_g, cfd_drag, best_time_s, decision, why, onshape_ref jsonb, created_by, created_at)
car_version_diffs(id, team_id, from_version_id, to_version_id, added jsonb, removed jsonb, changed jsonb)
test_runs(id, team_id, version_id, run_no, time_s, notes, created_at)
machines(id, team_id, name, kind)
machine_bookings(id, team_id, machine_id, user_id, starts_at, ends_at, version_id)
machining_runs(id, team_id, version_id, machine_id, toolpath_version, result, error, fix, created_by, created_at)
spec_checks(id, team_id, version_id, ruleset_id, rule_key, measured, passed, penalty, checked_at, checked_by)
sponsors(id, team_id, name, contact, stage, amount, in_kind, obligations jsonb, received_at)
budget_items(id, team_id, category, planned, actual, note)
evidence(id, team_id, type photo|note|decision|file, title, body, file_path, section, subtag, linked_type, linked_id, created_by, created_at)
handbook_pages(id, team_id, slug, title, body_md, auto boolean, updated_at)
channels(id, team_id, name, kind channel|thread|dm, linked_type, linked_id, archived)
channel_members(channel_id, user_id)  -- for dms
messages(id, channel_id, team_id, author_id, body, attachments jsonb, reply_to, edited_at, deleted_at, created_at)
reactions(message_id, user_id, emoji)
channel_reads(user_id, channel_id, last_read_at)
notifications(id, user_id, team_id, kind, payload jsonb, read_at, created_at)
reports(id, team_id, message_id, reporter_id, reason, resolved_at)
blackouts(id, user_id, starts_on, ends_on, reason)
ai_log(...)  -- §9.4
beta_requests(id, email, team_name, country, message, created_at)
```

RLS: a row is readable/writable iff `exists(select 1 from members m where m.team_id = row.team_id and m.user_id = auth.uid())`, with role checks for manager-only writes and teacher read-only (deny `messages`, `channels`, `checkins.stuck` for teachers via a view).

Collected personal data: email, display name, optional avatar, team membership, the work itself. Nothing else. No third-party analytics. Minimum age 13 stated at sign-up.

---

## 11. Design (summary — full rules in `docs/DESIGN.md`)
Dark-only product UI; marketing page alternates asphalt/concrete. Barlow Condensed for headings, Barlow body, JetBrains Mono for every number. One accent (marshal yellow) for CTAs and "new"; red only for start lights and penalties; green for pass. Hairlines, 4px radius max, no shadows, no gradients.

---

## 12. Work breakdown (tickets, in order)

Estimates are for Claude Code sessions with Alex reviewing; "S" ≤ 2 h, "M" ≤ 1 day, "L" 2–3 days.

**Milestone A — Foundation (week 1–2)**
- T1 (S) Repo scaffold per CLAUDE.md; tokens from DESIGN.md wired into Tailwind; fonts; base layout with rail/bottom bar. AC: empty app shell renders at 390 and 1280.
- T2 (M) Supabase local + cloud; auth (magic link, Google, Apple); `users`, `teams`, `members`, `invites` + RLS; login/onboarding create-or-join. AC §4.1.
- T3 (M) Planner logic + templates + unit tests (§6). No UI.
- T4 (M) Season setup screen using T3; events/milestones/tasks tables + RLS.
- T5 (M) Today screen (§4.2) with optimistic task tick. E2E smoke #1.

**Milestone B — Plan and team (week 3–4)**
- T6 (L) Board with realtime + drag; task detail drawer. E2E #2.
- T7 (M) Timeline Gantt SVG with drag + dependents.
- T8 (M) Workload tab + blackouts in settings.
- T9 (M) Warnings engine (§7.2) + Risks tab + risk register.
- T10 (S) Weekly check-in flow. T11 (M) Team screen, roles, teacher invite, settings incl. delete account.

**Milestone C — Chat (week 5–6)**
- T12 (L) Channels, messages, realtime, unread, mentions, reactions, attachments. E2E #3.
- T13 (M) Threads on tasks/versions/sponsors; slash actions; DMs; report/delete; web push with quiet hours.

**Milestone D — Car (week 7–9)**
- T14 (M) Spec rulesets JSON + evaluator + tests; Spec check tab (O3 must be answered).
- T15 (L) Versions tab + upload pipeline for GLB/STL/OBJ → storage, thumbnail, lite mesh.
- T16 (L) 3D viewer component (§5.5) incl. measurement → spec check.
- T17 (L) STEP conversion worker with `occt-import-js`; failure states.
- T18 (M) Version diff (§5.4) + "what's new" UI. E2E #4 (upload two GLBs, see diff).
- T19 (M) Onshape OAuth + pull latest.
- T20 (M) Workshop tab: machines, bookings, machining runs → handbook auto-pages.

**Milestone E — Money, portfolio, exports (week 10–11)**
- T21 (M) Sponsors kanban + obligations; budget + fundraising bar (O4 for CTA email).
- T22 (M) Evidence feed + checklist JSON + auto-evidence hooks.
- T23 (L) PDF exports (§4.6) + export firewall test. E2E #5.
- T24 (S) Handbook wiki.

**Milestone F — AI (week 12–14)**
- T25 (M) AI plumbing: route handlers, `ai_log`, budget, labels, how-used UI, AI-log screen + export.
- T26 (S) A1 warnings explained. T27 (M) A2 status report draft. T28 (S) A3 task split. T29 (M) A4 test-data summary. T30 (M) A5 portfolio gap review. T31 (L) A6 rules Q&A with retrieval. T32 (S) A7 catch-up. T33 (S) A8 workload. T34 (S) A9 sponsor email. T35 (S) `@pitwall` router.

**Milestone G — Marketing and launch (week 15–16)**
- T36 (L) Marketing page from the prototype + GSAP lights + 3D demo (§4.10, §5.6). T37 (S) Beta form. T38 (M) PWA manifest, offline composer, icons, Lighthouse pass. T39 (M) Privacy/terms pages, age gate text, data-deletion verified end to end.

**Post-v1**: Fusion via Autodesk APS (T40), Expo native wrapper (T41), organiser multi-team dashboard (T42), Hebrew UI (T43).

---

## 13. Non-functional requirements
- Performance: Today interactive < 2 s on 4G; chat send round-trip < 300 ms p95; viewer first frame < 3 s for lite meshes.
- Availability: Supabase + Vercel free/pro tiers; no custom servers.
- Accessibility: keyboard-navigable, focus states visible, colour never the only signal (pass/fail also has text), reduced-motion honoured.
- Localisation-ready: all UI strings in `src/messages/en.json`; dates via `Intl` in team timezone.
- Observability: Sentry-free for v1 (minors); server logs only, no PII in logs.

---

## 14. What "good" looks like at the end of v1
A team of six can sign up on their phones in two minutes, get a plan for their real deadline, run their week from Today and Chat, upload their car from Onshape or a STEP file and see on the pit display what changed in v4, catch a −10 g penalty before the scrutineers, and export a PM portfolio pack that a judge would recognise — with an AI-use log that a teacher would sign.
