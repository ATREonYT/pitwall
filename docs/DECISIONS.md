# Decisions

Choices the spec did not cover, appended as they are made. Format: date · ticket · decision · reason.

## 2026-09-16 · T1

- **Repo.** Pit Wall lives in `ATREonYT/pitwall`, a new repository. `City-boy` holds unrelated apps on a different stack.
- **Working name.** "Pit Wall" is used everywhere pending O1. Every user-facing string lives in `src/messages/en.json`, so the rename is one file plus the icon.
- **Next.js version.** Pinned to the latest 15.x (15.5.25) although Next 16 is current, because CLAUDE.md fixes the stack at 15. For the same reason ESLint stays on 9 (eslint-config-next 15 does not support 10) and TypeScript on 5 (7 is a different compiler).
- **Playwright version.** Pinned to 1.56.1 to match the Chromium build available in the Claude Code remote environment. Bump both together.
- **Supabase scripts.** `supabase:start`, `supabase:reset` and `db:generate` arrive in T2 with the config they need. T1 ships dev, build, start, typecheck, lint, test and e2e.
- **Tokens only.** Tailwind's default palette, shadows, radii, fonts and type scale are cleared in `src/app/globals.css` (`--color-*: initial` and friends) so only DESIGN.md tokens exist as utilities. `src/lib/design/design-rules.test.ts` fails the test run if a source file uses a default palette class, a raw hex class, a radius above 4px, a shadow, a gradient or an emoji.
- **Extra type sizes.** DESIGN §2 lists 12 to 64, but §4 uses 11px for mono labels, chips and timestamps and 15px for buttons and chat bodies. Both exist as `text-11` and `text-15`. Nothing else is added.
- **Accent hover.** DESIGN.md has no hover colour for primary buttons; the prototype uses `#FFD24A`, kept as the `accent-hover` token.
- **Nav active state.** Rail: ink text plus a 2px accent bar on the left. Bottom bar: accent text plus a 2px accent bar on top. Both also set `aria-current="page"`, so colour is never the only signal.
- **Rail state.** Expanded or collapsed is local component state, default expanded. Persisting it waits for the first ticket that introduces Zustand.
- **Icons.** Hand-drawn inline SVG in `src/components/ui/icons.tsx`. No icon library is in the stack list.
- **Wordmark.** The prototype draws its chequered flag with CSS repeating gradients; it is redrawn as an SVG so the "no gradients" rule holds literally.
- **Auth.** `/app/*` is open until T2 adds Supabase auth and the redirect to `/login` (SPEC §4.1).
- **Branching.** One branch per ticket named `claude/t<n>-<slug>`, merged into `main` by Alex. No direct pushes to `main`.

## 2026-09-16 · T2

- **Data access.** Server code uses Drizzle inside `withUser(userId, fn)`, a transaction that switches to the `authenticated` role with the user's id in `request.jwt.claims`. Every row-level security policy therefore applies to Drizzle queries exactly as it does through Supabase's API. `getAdminDb()` bypasses RLS and is reserved for trusted server work. supabase-js handles auth now and realtime and storage later.
- **Migrations pipeline.** `pnpm db:generate` runs drizzle-kit into `supabase/migrations` with timestamp prefixes, so the Supabase CLI applies them in order. Policies are declared in `src/lib/db/schema.ts`; functions, the profile trigger and grants are custom migrations. Order: RLS helper predicates, then tables and policies, then grants and RPC.
- **RLS predicates are SECURITY DEFINER functions.** A policy on `members` that queried `members` directly would recurse; `is_member`, `is_manager` and `shares_team_with` run as the owner and pin `search_path`.
- **Team creation and joining are database functions** (`create_team`, `join_team`) so the team row and the membership row land in one transaction and the invite code lookup never exposes other teams.
- **Invite codes.** Six characters from a 32-character alphabet without 0, O, 1 and I, generated with `random()`; regeneration arrives in T11. The join form normalises spaces, dashes and case.
- **Email links use a token hash.** Sign-in emails point at `/auth/confirm?token_hash=…` (custom templates in `supabase/templates`), which works when the link is opened on a different device from the one that asked for it. OAuth goes through `/auth/callback` with a PKCE code. The same two templates must be pasted into the cloud project's Auth settings.
- **Where you were going.** The login form stores the intended path in a `pw_next` cookie because email links cannot carry it; the confirm route reads and clears it.
- **Active team lives in the `pw_team` cookie**, set by the create, join and switch actions and validated against memberships on every read. The top bar shows a switcher only when the user belongs to several teams.
- **OAuth buttons are hidden** until `NEXT_PUBLIC_AUTH_PROVIDERS` lists them, because Google needs a Cloud OAuth client and Apple needs a developer account (O5) that Alex must set up in Supabase first.
- **Onboarding order in T2 is create, then invite.** Season setup (T4) will be inserted between them. The invite step shows the code with Web Share and a clipboard fallback; the teacher email field arrives in T11.
- **Sign out sits on the Settings screen** until T11 designs Settings properly.
- **Countries come from ICU.** The country select is derived from `Intl.DisplayNames` region names at render time rather than a hand-maintained list; pseudo-regions (EU, UN, ZZ, QO and the pseudo-locales) are filtered out.
- **Season label default assumes a September start.** TODO(spec): confirm per ruleset.
- **No self-leave.** The spec gives managers the power to remove members; a member leaving on their own is not specified and is left out. TODO(spec).
- **RLS tests need a real Postgres.** `src/lib/db/rls.test.ts` runs only with `TEST_DATABASE_URL` set. It creates a throw-away database, applies a small stub of Supabase's `auth` schema, then every migration, and exercises the policies as four users and the anon role.
- **The sandbox cannot run `supabase start`** (container image downloads are blocked), so the login round trip is verified on Alex's machine through the Playwright flow, which skips itself when Supabase is not running.

## 2026-09-16 · Templates (Alex's decision)

- **Build on templates, free option.** Alex chose a template-based look over the bespoke DESIGN.md rules and, after Tailwind Plus checkout friction, the free route. The app uses shadcn/ui components and its sidebar and login blocks; the public site uses Launch UI (MIT, Next.js and Tailwind 4, built on shadcn). Both are vendored into the repo because the sandbox cannot reach the shadcn registry, and both are re-themed with the brand tokens.
- **Where the templates live.** shadcn components in `src/components/ui` (copied from the shadcn-ui/ui monorepo, imports rewritten); Launch UI primitives in `src/components/marketing/ui` and its sections, adapted to our content, in `src/components/marketing/sections`. Vendored code keeps the templates' formatting.
- **What survived from DESIGN.md.** The colour tokens (mapped onto `--background`, `--primary`, `--sidebar` and friends), the three fonts, dark-only, the copy rules, no emoji. Display headings keep Barlow Condensed uppercase through the `font-display` utility. Dropped: the 4px radius cap, the no-shadow and no-gradient rules, hand-drawn icons (lucide now), and the prototype's light paper sections. The design-rules test was narrowed accordingly and exempts vendored code from the palette check.
- **Dependencies added for the templates:** radix-ui, class-variance-authority, clsx, tailwind-merge, lucide-react, sonner, tw-animate-css. Motion (Framer) and GSAP from the original stack are not needed by the templates and were not added.
- **Breakpoints.** The shadcn sidebar treats widths under 768px as mobile, so the phone bottom bar now hides at 768px rather than the spec's 1024px, to avoid showing both at once.

## Landing design pass (editorial sports-studio direction)

Alex asked for the landing page to take inspiration from graphichunters.com, a sports-only creative studio.
The site itself is not reachable from the build sandbox, so the pass works from how their identity is
described: experimental oversized typography, "motion and heat", structured grids with bold asymmetric
forms, large high-contrast panels, a disciplined typographic system.

- **Type does the work.** Hero and section headlines use the condensed display face at viewport-scaled
  sizes (`clamp`), the penalty numbers become an editorial list of oversized figures, and the footer ends
  on a wordmark that spans the page. No new fonts.
- **Drawn UI, not photos.** The module grid is a bento layout whose tiles carry small SVG fragments of the
  product's own screens (Gantt, tasks, versions, spec check, workshop grid, budget bar, evidence tiles,
  handbook lines). They are decorative (`aria-hidden`) and use only theme colours, so they stay in step
  with the brand and cost nothing to load.
- **One high-contrast block.** The sponsorship section is a full-bleed brand-yellow panel with black type;
  the tier column gets an `inverse` variant for it. The floating navbar's backdrop was darkened so it
  stays readable over that panel.
- **Motion, but polite.** A CSS-only marquee strip (solid band plus an outlined strip running the other
  way), a scroll progress line, and a small `Reveal` wrapper that slides sections in on first view.
  Content is server-rendered visible; elements are only hidden after mount, and everything is disabled
  under `prefers-reduced-motion`. No animation library was added.
- **Copy rules unchanged.** All new strings live in `src/messages/en.json`; no exclamation marks, no emoji.

## Landing, second pass: media first (graphichunters.com as the reference)

The reference site could not be opened from the build sandbox, so the first pass worked from adjectives
and missed. Search results gave hard facts instead: the current GRAPHICHUNTERS® site is warm near-black
`#242021` with a burnt orange `#DE5126`, tagged Clean, Typography, Photo & Video and Microinteractions,
opens on "We are always hunting the next…", and was built by Dennis Snellenberg (huge type over
full-bleed media, smooth motion). Its earlier version was `#0A0A0A` with lime `#9BFA00`.

What that changed:

- **Media carries the page.** The hero is a full-viewport canvas of airflow around a CO2 car, particle
  trails coloured on a heat ramp (yellow, orange, red), with the headline laid over it. The lights and
  timing board moved into a wide showreel panel under the hero. The module tiles became four large
  product screens (season plan, spec check, versions, workshop) built in HTML from example data, with the
  other four modules as a list. Photos were not an option, so the product is the imagery.
- **One rotating word.** "Built for the next" followed by deadline, CNC slot, scrutineering, portfolio,
  race day. Screen readers get the whole list once; reduced motion shows the first word.
- **Heat as a gradient, not a new brand.** `--heat` (orange) sits between the brand yellow and the danger
  red for the marquee band and the rotating word. The palette stays yellow by default; the orange on warm
  black look is a token swap and was screenshotted as an alternative for Alex to choose.
- **Motion budget.** Canvas pauses off-screen and in hidden tabs, capped at 1.5x device pixels; scroll
  parallax uses CSS scroll-driven animation only where supported; everything is off under
  `prefers-reduced-motion`. No animation library added.
- **Copy rules unchanged.** New strings in `src/messages/en.json`, no exclamation marks, no emoji.
  Example spec values are labelled "Example ruleset" pending O3.

## 2026-09-17 · Logo

- **The mark is a pit board on its pole.** A pit board is the sign the team holds out over the pit wall to talk to the driver (position, gap, box). Drawn on a 32-unit grid: board 24 by 18, pole 6 wide, two message slots 4 tall on a 2-unit gap, every edge on an even unit so it stays sharp at 16 and 32 pixels. It also reads as a flag and as a square-shouldered P. It replaces the chequered flag, which was a cliché.
- **Built, not generated.** The lockups are real vector outlines of Barlow Condensed ExtraBold (cap height 100 units, mark visible height equal to the cap height, gap 0.34 of the cap height, letter spacing 0.012 em), produced by a script from the typeface, so the SVG files need no font installed. No image generator was used.
- **Colour rules.** Yellow mark with a white word on dark; all black on yellow or white; a white mono version for one-colour use. Never a gradient, never an outline. Under 20 px the mark drops to one slot (`simple`).
- **Files.** `public/brand/` holds the SVGs (mark, horizontal and stacked lockups in each colour, favicon, app icons) and PNG exports (512, 192 and 180 icons, a 256 mark) plus the overview sheet. `src/app/icon.svg` is the favicon. The in-app `Mark` component carries the same path data.
- **Name change safe.** The mark does not depend on the name, so it survives O1.

## 2026-09-18 · Blue foundation (Alex's brief)

- **Palette, radius, type.** Yellow on cool black gave way to blue on deep navy, 14 px base radius, Geist Sans and Geist Mono (from the `geist` package) with Saira Bold for display. DESIGN.md §1 and `globals.css` carry the values; the design-rules test still ties them together. Reason: Alex wants it softer on the eyes, rounder and more premium.
- **Motion library.** `motion` (Framer Motion, listed in CLAUDE.md's stack) is now in use for reveals, staggers, lifts, layout animation and counters. GSAP remains unused.
- **No competition names in the product.** Alex's rule: the product is for school racing teams but is independent, so no user-facing string names the competition or the motorsport. `src/messages/names.test.ts` fails the build if one appears. The footer says "Independent project. Not affiliated with any competition organiser."
- **Landing is show, don't tell.** One line per section and the product itself on screen. The hero embeds the real Today screen inside a product window; the penalty list, marquees, timing board, FAQ and drawn tiles were removed. They live in git history if a demo wants them back.
- **Today ships early with example data.** The Today screen (SPEC §4.2) exists now as pure presentation with an example loader, marked "Example data" in the UI, so the landing page can show the product and the workspace has a face. T4 and T5 replace the loader with real queries; the components take typed data and an `onDone` hook for persistence. This is a deliberate step ahead of ticket order at Alex's request.
- **Workspace shell.** The shadcn sidebar's `inset` variant gives the rounded main panel; the phone bar became a floating pill. Test ids and roles are unchanged.
- **Direction lives in `docs/DIRECTION.md`**, updated at the end of every design session.

## 2026-09-18 · Reference pass (Alex's recording)

- **Panels overlap rather than pin.** The reference pins each section and slides the next over it. True `position: sticky` stacking hides the bottom of any panel taller than the viewport (the Today panel is), so panels sit in normal flow, overlapping the previous one by their 28 px rounded top with a soft shadow, and only the hero (always one viewport tall) shrinks away with a scroll-driven animation. A JS stack that pins only panels that fit is noted in DIRECTION.md.
- **Procedural ribbon.** Their hero is a rendered holographic ribbon; ours is layered SVG strokes with gradients, blur and a glow, in the brand blues, breathing slowly with `motion`. No image asset, no license, recolours with the tokens.
- **Uppercase display.** Headlines are Saira Bold uppercase with 0.92 leading (`display-caps`), one line of copy per panel, arriving word by word on first view.
- **Intro splash.** A CSS-timed 1.5 s wordmark splash on the first visit of a session (`sessionStorage`), never for reduced motion, never blocking render.
- **Removed from the landing:** the AI log panel and the tier cards, replaced by the white statement panel and the editorial free list. They remain in git history.

## 2026-09-18 · Workspace, Linear pass (Alex's brief)

- **Reference.** Linear was chosen as the workspace reference after a search for what the best-designed daily tools do: command menu, rows over cards, hairlines over whitespace, one row rhythm, receding headers, muted surfaces with a single accent. Notes in `docs/DIRECTION.md`.
- **Every SPEC §4 screen exists as presentation now,** ahead of its ticket, with example data from `src/messages/en.json` under `demo` and an "Example data" pill in every header. Components take typed data; the tickets replace the loaders and add persistence, drag, realtime and exports. This repeats the Today decision at Alex's request ("add these features into the workspace").
- **Spec evaluator shipped early** (`src/lib/spec/evaluate.ts`, unit tested): numeric rules with a minimum, a maximum or both, penalty per unit or part thereof, and boolean declarations. The example ruleset carries the SPEC §7.3 values and is flagged unverified until O3.
- **Tabs are local state** (`ViewTabs`) until a ticket needs URL state.
- **Landing crispness.** Display weight 800, a sharper ribbon (no blur on the strokes, only the glow underneath), grain, 32 px corners, no light cards, no box around the beta form.

## 2026-09-18 · Workspace, connected pass (Alex's brief: "simpler, all logically connected, very techy")

- **One example season in TypeScript, not strings in `en.json`.** The `demo` block is gone. `src/lib/season/types.ts` defines the season (team, event, members, milestones, tasks, versions, runs, bookings, sponsors, budget, evidence, channels, messages, risks, check-ins, spec records, portfolios) and `example.ts` seeds one team. Reason: the screens must agree with each other, and that needs one typed object, selectors and tests, which a translation file cannot give. UI copy stays in `en.json`.
- **Derived, never typed.** Next tasks, blocking, workload, milestone progress, the critical path, checklist coverage, unread counts and every warning are computed in `derive.ts` and `warnings.ts` (unit tested), so a tick on Today changes the board, the workload and the warnings at once. Warning thresholds are constants there (6 h per week overloaded, 14-day window, 7 idle days) until T9 makes them settings.
- **A client store now, persistence later.** `useSeason` (zustand) holds the season and applies actions optimistically: complete, status, assign, add task, check-in, obligations, spec record, send message (with `/task`), mark read. Tickets T3 to T24 replace the seed with Supabase queries and make each action persist; the components do not change. Supersedes "components take typed data" from the Linear pass.
- **Drawers over pages.** Task, milestone, sponsor, check-in and new-task open as a right sheet (`src/components/workspace/drawers.tsx`), driven by `useUi`, so nobody loses their place. Versions are the one thing with a page (`/app/car/v/[id]`) because a version carries runs, records, evidence and a thread. Supersedes "Tabs are local state": tabs and filters live in the URL so warnings can deep-link.
- **Keys everywhere.** Tasks carry a key from the team prefix (`FR-12`) shown in mono at a fixed width in every row, card, thread name and warning. It is the handle people will say out loud in the workshop.
- **One command menu.** ⌘K, "c" and "g" sequences are wired once by the shell; the sidebar row and the phone icon only open it. Two instances (the earlier code) meant two dialogs and an Escape that closed only one.
- **Hydration rule.** Anything that animates a number renders its final value first (`Counter`), so reduced-motion users and the server agree.

## 2026-09-18 · Instrument pass (Alex's brief: "more simple, more techy, not AI slop, better graphs, drag the tasks")

- **Fonts return to DESIGN.md §2.** Barlow (UI), Barlow Condensed (display and big figures), JetBrains Mono (numbers and labels), loaded with `next/font/google`. The Geist package is gone. Reason: the earlier Geist and Saira pass read as generic; the condensed face is the racing voice and the logo already uses it.
- **Radius 6 px, pills only for tags.** Controls 4 px, panels 6 px, dialogs 8 px; the sidebar is flat with a hairline; the phone bar is a flat bar with a top indicator. DESIGN.md §1 and §3 updated.
- **A validated chart palette.** Four categorical colours (`--cat-1..4`) chosen with the data-visualisation validator on the dark surface (lightness band, chroma, colour-vision deficiency separation, contrast). The remaining 6 to 8 ΔE pair is legal because every chart also labels or gaps its marks. Status colours stay reserved for state; the fastest lap time is violet on purpose (timing-screen convention).
- **Hand-drawn charts, one tooltip.** `src/components/charts`: line, columns, horizontal bars, segmented progress, matrix, coverage map, a scale helper and a width hook. Rules from the dataviz method: thin marks, hairline solid grids, clean ticks, one axis, the extreme labelled, a legend only for two or more series, hover tooltips that never gate a value. One deliberate exception: big figures use the condensed display face rather than the body sans.
- **Drag and drop without a dependency.** CLAUDE.md fixes the stack, so `src/components/workspace/drag.tsx` drives board and sponsor columns with pointer events: a 6 px threshold with a mouse, the grip handle with a finger so lists still scroll, a ghost that follows the pointer, Escape to cancel, the click right after a drop swallowed once. The task drawer remains the keyboard path for status.
- **Season dates.** The example season carries a start date and a "today" so the timeline shows real dates and the evidence strip can bucket by week. Real teams use the clock.
- **Unique jump letters.** `g` then t, p, c, m, f (portfolio), h (chat), e (team), s; the first-letter rule collided on p, c and t. Defined once in `src/lib/nav.ts`, shown in the sidebar and the command menu.
- **Research grounded the look, nothing was copied.** No live direct competitor exists; the closest analogues are FTC/FRC tools. The instrument rules (type, hairlines, status language, precision timelines) and the portfolio patterns (coverage map, None / Thin / Solid, page budgets) came from published write-ups of Linear, Grafana, PostHog, Supabase, F1 timing and engineering-notebook tools. Notes in `docs/DIRECTION.md`.

## 2026-09-19 · Surface pass (Alex's reference frames)

- **Lines came out of the interface.** Alex: the rules splitting the UI "throw the AI make away". A section is now a `--panel` surface with one soft border, rows carry no rule and lift on hover, and whitespace does the separating. Hairlines survive only as chart and calendar grids, where a grid is what makes the data readable. This supersedes the hairline rhythm from the instrument pass; the row rhythm itself (40 px, 48 px for two lines) is unchanged.
- **Inter, not Barlow.** The reference sets its headline in a modern grotesque in sentence case, which is also what the workspaces Alex likes use. Inter replaces Barlow and Barlow Condensed; JetBrains Mono keeps every number and micro-label. The wordmark is the one uppercase, letterspaced thing, and the footer sets it in black italic. DESIGN.md §2 rewritten.
- **Radius 12 px.** Rows 8, panels 12, product windows 20, page panels 28, status tags and avatars circular, public-site buttons pills. Alex: "make it more round".
- **No glow.** The hero ribbon became a chrome sweep: crisp gradients, one specular hairline, no blur filter and no bloom. `glow-brand` is now a whisper behind hero media, the film grain dropped to a quarter of its opacity, and the backdrop blurs came off the headers. Alex: the glare "gives away Claude".
- **The workspace sits in an inset panel.** The sidebar is on the darker canvas and the content in a rounded panel beside it, the way the tools Alex called "new" lay themselves out. Tabs became a segmented pill instead of an underline, because an underline is another rule.
- **Today leads with what is missing.** Four counts open the screen (overdue, due this week, blocked, no owner) and each links to the board filtered to it. Nothing on Today counts finished work. A done task no longer renders a due date, so a completed item can never read "Overdue 30d".
- **Calendars are for reading.** The workshop week gained dated day headers, hour labels on the grid, a lit column for today and bookings that carry their own time range. The season strip names its months and marks the current week.

## 2026-09-19 · Live dates, commands and the last white page

- **The example season rides the real calendar.** `exampleSeason()` anchors "today" to the actual date and puts the team in week 6 of 14, and every version, run, evidence item, export and blackout is written as an offset from it. Nothing on screen can drift out of date while the product waits for its database. `parseShortDate` now rolls the year forward for a season that crosses New Year.
- **No white page.** The AI stance panel was the one light surface on the site and it hurt to land on. It is our dark ground with the accent carrying the lead sentence. `--light` stays in the tokens for glass highlights only.
- **One way between the site and the workspace.** The preview lost its Landing and Workspace tabs. The name in the top left goes home to the landing from anywhere in the product, and the landing has a "See the workspace" button beside the beta call. The snapshot guard follows the same links rather than talking to a wrapper.
- **Chat commands work.** `src/lib/season/commands.ts` holds the registry and the parser; the store runs them and returns what happened, so the composer answers without inventing a teammate. `/task`, `/decision`, `/version`, `/done`, `/assign`, `/checkin` and `/help` all do something real, with a hint menu on `/` and Tab to complete. Unit tested in `store.test.ts`. The AI router (`@pitwall`, T35) stays a separate ticket.
- **Motion has a budget.** Sections cross-fade and lift 6 px on a route change, money figures count up once on first view, and money bars draw from the left once. Everything is off under reduced motion.
- **Columns stopped being boxes.** On the board and the sponsor pipeline the cards are the only surfaces; a column is a label and a stack, so four empty containers never stare back. Alex: "make these boxes look less ai everywhere".

## 2026-09-19 · One layout for every monitor, and a switch that never blanks

- **The root type is fluid, so the whole system scales.** `clamp(16px, 12px + 0.3125vw, 21px)` on `html`: 16px on a laptop, 18px at 1920, 20px at 2560, capped at 21px so an ultrawide does not become a poster. Everything else was already in rem, so spacing, radii, controls and containers follow. Every hardcoded `text-[13px]`-style value in our own code became rem in the same pass, and `--spacing-container` moved to rem. Phones and tablets stay at the baseline, where the responsive layout already fits. Measured at six widths: no horizontal overflow anywhere.
- **Charts are drawn in SVG pixels, which ignore rem,** so `useRootScale()` reports how far the root type has grown and the timeline, line and column charts multiply their geometry by it. The timeline also widens its weeks to fill the panel on a large screen instead of leaving it half empty.
- **Nothing animates out on a route change.** `AnimatePresence mode="wait"` held the old screen, played a 220 ms exit, and only then mounted the new one, which left an empty frame: the black flash Alex saw. The new screen now fades and lifts in while the old one is replaced in the same commit. Watched at 16 ms intervals across a switch: zero frames with an empty content region.

## 2026-09-19 · Bolder type, detailed charts, and a team page about the team

Research first: two passes over the design systems and docs that publish their numbers — GitHub Primer, Atlassian, Monday, Grafana, Datadog, Vercel, Retool, Linear, Asana, Notion, PostHog, Plausible, Observable Plot, Vega-Lite and the BBC and FT chart style guides. What we took, and how it is tuned to us:

- **Type roles instead of ad-hoc sizes.** Eight utilities in `globals.css` (`page-title`, `metric-xl`, `metric`, `metric-sm`, `section-title`, `row-title`, `row-meta`, `col-head`) now carry every piece of text in the product, and the screens were swept onto them. Atlassian keeps metric tokens separate from headings and Primer distinguishes a title from a subtitle by weight at the same size; both are right, and both were things we were doing by hand and inconsistently. Section headings became readable words rather than dim mono labels, and the mono label survives where it belongs: column headings and figure captions.
- **Fill the screen by adding columns, not by stretching rows.** Datadog splits a wide dashboard into two grids rather than letting one grid sprawl; Primer's right pane grows to 320 px and stops. Ours: a `.gutter` with a `120rem` cap in rem, and `SplitScreen` for a working column plus a rail. Today, Settings, the budget and the versions table all gained a rail; the portfolio's day groups and checklist sections go two-up. Nothing was made wider to fill space.
- **Charts say what the number is before they draw it.** Every line chart now opens with the current value and the step change that got there (coloured by whether that direction is an improvement, which is not always "up"), and closes with low, high, mean and the number of readings. Tick density follows the pixels available instead of a constant. A threshold is a dashed line **and** a faint band on the failing side, labelled, with the label moved off the last point. The mass trend takes its floor from the ruleset itself, so the chart cannot disagree with the spec check.
- **A burn-up, because a progress bar cannot show a cliff.** `burnUp()` counts what the plan has committed to by each week against what is actually finished, and the shaded gap between them is the work owed. The example season's step at week 7 is the point: the team is level today and has eight tasks landing next week. Tasks carry a `doneWeek` so the finished line is real rather than inferred.
- **Planned against actual is a bullet chart, not two bars.** One track, the actual as the bar, the plan as a tick on it, and the three numbers in tabular columns that can be read down. The bar turns red past its own plan, so an overrun is visible before the numbers are.
- **The team page is about the team.** It opens with the team: monogram, name, class, week, people, open work and committed hours against capacity. Then the roster, where a person is a name, the job they actually do, the role they are allowed to edit with, what they are next up for, and their load against the per-person limit. The join code sits in the rail with copy, share and regenerate, because that is the one thing a visitor to this page came to do.

## 2026-09-19 · A workspace you work in, in your own colours

Alex: "it looks like pure data... make it more collaborative... you can get lost easily... let me change the colours to match teams and upload a team logo."

- **The task drawer became the place work happens.** Status, owner and due date are one tap each (Today, Tomorrow, Next week beside the readout, because those are the three moves anyone actually makes). The title and the description are editable in place. Underneath, the task's own comments with a composer, and a nudge that posts "who asked for an update" into the thread rather than a silent flag. A task with no thread gets one the first time somebody says something in it.
- **Handing work out is one screen, not a hunt.** "Hand out work" opens a sheet with every person and the hours they already carry, then the open tasks under three tabs: no owner, late, all open. Pick the person once, tap the tasks. It is on Today, on Plan, on the "no owner" tile and on each teammate's card. Only the manager sees it, because only the manager does it.
- **A trail, so nobody has to ask what moved.** Every action that changes something the team can see writes one line naming who did it: gave, moved, finished, commented, nudged, checked in, added evidence, saved a rules check. It is on Today's rail and it animates in as things happen. Sixty lines are kept; the rest fall off the end.
- **Your colour, your badge, your name, your row height.** "Team look" sets eight accents that rewrite the brand tokens only, a badge uploaded from the browser (squared to 160 px and stored as a data URI), the team's own name, and comfortable or compact rows. Status colours never move: a team's colour must never be mistaken for "this is fine". The choices are saved in the browser now and move to the team row with T11.
- **Getting lost is a question about the place, not the keyboard.** Every screen carries a one-line subtitle saying what it is for, and `?` opens a sheet that names each section in a sentence beside its jump key, with the chat commands underneath. The sidebar footer carries both it and Team look, so a mouse can reach what the keyboard can.
- **The commands grew up.** Eleven now, grouped into make, change, find and you: `/due`, `/block`, `/who` and `/find` join the originals. The menu springs up from the composer, arrow keys move through it, Tab or Enter completes, Escape clears, and the footer shows a real filled-in example of whatever is highlighted. Once a command's name is complete the menu is replaced by a single line that keeps saying what Enter will do. `/find` answers with clickable tasks.

## 2026-09-19 · The car in three dimensions

Alex: "make the car 3d view... importable from fusion, blender, etc... if i have a render of a car ready, i can just push it straight to the website... spin it around, try on sponsor placement, press on different parts, see what is new, get info on what each part now does, and track the whole car progress."

- **One new dependency: three.js.** A viewer that opens whatever a team exports cannot be hand-written, and tickets T15 to T17 already committed to one. It is loaded only when the 3D tab is opened (`viewer/lazy.tsx`), so Car's first load is unchanged at 166 kB and three arrives in its own chunk.
- **Whatever comes out of CAD, opens.** GLB, glTF, OBJ and STL, read in the browser with no upload and no server round trip. STEP and native CAD files say plainly that they need converting rather than failing silently, and the empty state lists the export steps for Fusion, Onshape, SolidWorks, Inventor, Blender and the rest, including the one thing that matters: keep the bodies separate and name them, because those names become the parts you can click.
- **Units are guessed, not assumed.** Files carry no units worth trusting: Fusion writes millimetres, Blender writes metres, STL says nothing. `guessUnit()` picks whichever makes the longest edge closest to the length a car of this class actually is, and one tap corrects it. Every measurement on screen is then real millimetres.
- **The camera frames the box, not the sphere.** A car is long and thin, so a bounding-sphere fit leaves half the panel empty. `distanceFor()` projects the eight corners onto the camera's own axes and fits the tighter of the two, which is why Side fills the width and Angle still holds the nose.
- **Clicking a part is the point.** A ray hit maps the mesh name back to a part through a loose pattern list, so `FrontWing`, `front_wing_01` and `WING-F` all land in the same place and an unrecognised name still gets a readable one. Each part shows what it is for, its real size, its share of the car and how many triangles it costs, and the team can write what changing it did.
- **What changed is measured, not claimed.** The previous version's model is read in the background without a renderer (`inspectModel`), and a part is new when the old model had no node by that name and reshaped when its bounding size moved by more than 2 %. In that mode the moved parts light up and everything else goes flat and dim.
- **Sponsors go on the car, not on a mock-up.** Pick a sponsor, click the bodywork, and a decal is projected onto the real surface with `DecalGeometry`, with size and angle on sliders. The placement is saved with the version so the pit display and the portfolio can use the same layout.
- **A render is a first-class thing to push.** Drop a PNG or JPEG of a finished render and it sits beside the model, because that is what a team has ready first.
- **What the browser holds and what it does not.** Notes, decals, renders and the unit choice are saved in the browser. A dropped model lives as long as the tab does, and the screen says so: uploading to team storage is ticket T15, not something to pretend about.
- **The example car is real geometry.** `scripts/make-demo-car.mjs` writes two GLB files by hand, v4 and v3, differing in nose length, rear wing angle and a rear shroud that v4 drops, so the viewer has something to spin and something real to compare before anyone uploads anything.

## 2026-09-19 · A car worth looking at

Alex: "find a well built model of a STEM racing car that someone published and put it in the viewer... the car model you took screenshots of looks bad."

- **Nothing could be downloaded.** Every model host is blocked by this environment's egress proxy — Sketchfab, Poly Pizza, Thingiverse, GrabCAD, Printables — and GitHub search is scoped to our own repository. So the example car is modelled rather than borrowed, which also sidesteps the licensing question: most published team cars are CC-BY at best, and shipping one inside the product would need attribution and permission we do not have.
- **The example car is now lofted, not blocked out.** `scripts/lib/surface.mjs` welds vertices and averages face normals by area, so the hull reads as a curved shell. The body is a run of eighteen cross-sections — a flat floor with a superellipse over it, giving upright flanks, a soft shoulder and a rounded roof — with a waist between the axles that stops it reading as a brick. Wings are NACA four-digit sections with cosine-spaced points, tapered and swept to the tips. Wheels are a swept tyre profile with rounded shoulders, an alloy rim, a hub and five spokes. 9,800 triangles, 298 kB.
- **A part can have more than one material.** A glTF node with two materials arrives from the loader as a group holding `wheel` and `wheel_1`, which the viewer was listing as two parts. It now folds them back together by the group's name, so a wheel is one row that selects, hides, focuses and explodes as one thing. That matters more for real CAD exports than for ours.
- **The panel reframes when it changes size.** The rail beside the viewer is a different height in each mode, so the canvas changes shape underneath the camera. It refits on resize unless somebody has orbited or zoomed, in which case their view is theirs.

## 2026-09-19 · The import, checked against the tools teams actually use

Alex, with a screenshot of "Could not read that file": "can you make the car model be more realistic... i want it to look good in the preview, and can you make the file import work good because right now it doesnt load and then run a check if it would load if imported from fusion or blender."

- **A model is rarely one file.** That error was almost always a glTF that had been exported next to a `.bin`, or an OBJ next to its `.mtl`: the loader asked for the second file, the browser had never been given it, and the whole load failed. The pickers now take several files at once. The main model is chosen by format and everything else becomes a sidecar the loader resolves through a `LoadingManager.setURLModifier`, matched on filename rather than on the path the exporter happened to write. So "select all, drop them in" works, which is what anybody would try first.
- **Every file gets its own reading of its units.** A version remembered the unit you last chose for it, so opening a Blender export in metres after a Fusion export in millimetres measured the new car a thousand times too large. A new file now clears that memory and is measured fresh. The import check caught this, not a person.
- **The check is a script, not a promise.** `scripts/make-fixtures.mjs` writes the same car the way each tool really exports it — Fusion in millimetres, Blender in metres with the scale on the node, glTF separate and embedded, OBJ with and without its material file, binary and ASCII STL, SolidWorks in inches, and a STEP file — and `scripts/check-imports.mjs` opens the real viewer, hands each set to the real picker and reads what ends up on screen. Ten exports, all of them open; STEP is turned away with the sentence about converting it. It asserts on the filename shown, not only the figures, because the example already on screen is the same car and the numbers alone would have looked right even if an upload had done nothing.
- **The car reads as a single-seater now.** A cockpit opening with a headrest and a halo over it, an airbox behind the driver's head, sidepods with inlets, a floor and plank under the car, a two-element rear wing on twin pylons, and the four wheels held away from the body on stub axles the way an open-wheel car holds them. Twenty-two named parts, 11,404 triangles, 341 kB. It is a model of the class of car, not a copy of any team's.
- **The figure on screen comes from the file.** The example's size was a number typed into the source, and it was wrong the moment the car was rebuilt. The generator now writes `src/lib/car/examples.json` beside the GLB files, so the two cannot drift.

## 2026-09-20 · The viewer was blank everywhere except where it was tested

Alex: "i cant see the car again in the preview."

- **The snapshot was only ever opened from a file on disk, which has no content security policy.** Published, it is served over http inside a frame under a policy, and that policy has no `data:` in `connect-src`. The example car was being carried as a `data:model/gltf-binary` URI, so the loader's fetch was refused: `Refused to connect to 'data:model/gltf-binary;base64,…'`. The page rendered, the canvas appeared, WebGL was fine, and the car never arrived. Nothing in the console of the copy being tested, because that copy was never under a policy.
- **The bytes travel beside the path now, not inside it.** The page keeps asking for `/demo/car-v4.glb` and the snapshot's guard answers from `window.__PW_FILES`, decoding base64 into a `Response`. No network request and no `data:` URL, so no policy has an opinion about it.
- **A stylesheet has to actually load.** Neutralising the chunk stylesheets the app re-inserts by pointing them at `data:text/css,` is itself refused under `style-src`, and pointing them at nothing is worse: the app waits on a load event that never comes and renders nothing at all. They now point at a real empty `noop.css` beside the page, which loads, fires, and offends nobody.
- **Both scripts moved into the repo, because a check that only exists in a scratch directory is not a check.** `pnpm snapshot` builds it and `pnpm snapshot:check` serves it over http, in a frame, under the policy a host applies, and fails unless the car is on screen with its parts counted. Reverting one page to the old `data:` URI makes it exit 1 with the refusal quoted, which is how it was confirmed to be worth running.

## 2026-09-20 · A calendar, not a chart

Alex: "make the calendar way understandable, make it say names of who is in charge, make it show dates better, make it have reminders a day in advance, make it have all those well made perks of a good timetable that is easily readable."

- **A plan written in weeks is a plan nobody checks on a Tuesday.** The timeline is a good chart and a bad calendar. `src/lib/season/calendar.ts` resolves the whole season to real days — milestones, task due dates, workshop bookings, exam blackouts, the deadline and the event — and the screens only have to draw it. It is the first tab on Plan now, because "calendar" is what this is called when you are looking for it.
- **Every line names a person.** A milestone owned a job, not somebody: `ownerRole` was "Design", which cannot be chased. Milestones carry an `ownerId` as well, the name and initials are on every row, and a task with nobody on it says so rather than quietly showing nothing.
- **Dates say how far away they are.** Weekday and date on every header, then the distance underneath: today, tomorrow, in four days, three days late. The distance is what people act on; the date is what they need to write down.
- **The day-before reminder is the only one worth having.** Today is too late to start anything and a week out is too far away to act on, so what lands tomorrow gets a band of its own, naming each thing and who has it. It sits at the top of the calendar and at the top of Today, which is the screen somebody opens who never opens the calendar.
- **One number per idea.** The late count was going to say four while the overdue figure on Today said zero, because it was also counting milestones, and a milestone with no tasks under it had told us nothing at all. Entries now carry whether their state is actually known, and the late count is tasks only: a milestone running behind is already said better by the warnings engine, and two different numbers under the same word is how a screen stops being trusted.
- **The grid is always six weeks.** Paging a month never changes how many rows there are, so the eye stays where it was. Weekends sit back, days outside the month fade, today is a filled circle, and a day with more than two things says how many more rather than growing.
- **Six colours with no key is a puzzle.** There is a legend under the grid.

## 2026-09-20 · A car somebody else made, and one thing that is still not possible

- **A published model is in there now.** Every model host is still blocked from this machine — Sketchfab, Printables, Poly Pizza, and threejs.org with them — but `raw.githubusercontent.com` is not, which puts the Khronos glTF sample assets in reach. Car Concept is CC-BY-4.0, so it can actually be shipped, and `scripts/fetch-showcase-car.mjs` refuses to run if that ever stops being true. The credit is written next to the file and shown wherever the model is.
- **It is a concept road car, not an open-wheel single-seater.** That is the honest limit: nothing open-wheel with a licence that permits redistribution was reachable, and most published team cars are not redistributable at all. What it does give is a fully textured, 213,000 triangle model with clear-coated paint and glass, which is the point — it shows what a real render looks like in the viewer.
- **It declares its own units.** The guess assumes a car of the class this product is for, about a fifth of a metre long, so a full-size road car came out read as inches and measured wrong. Anything we ship states its units instead of being guessed at, and it measures 4.36 m as it should.

## 2026-09-20 · Research before building: AI in the competition, and what Instagram actually allows

Alex: "add some ai features... a personal engineer which operates by stem rules and helps you keep everything legal, but before adding it make sure you do research on how everything works there with AI... add a section for the marketing department... it can access the instagram accounts with agents... first do some research on that sector."

- **The competition published its own guidance on AI in March 2026, and the product's §9 design already matches it.** Its principle is one sentence, "you can use every tool, but you must understand every outcome", and its mechanism is a log: every use of AI recorded with the date, the tool and version, the project area, the prompt or task, how the output was used or modified, and how it was verified, attached to the portfolio as an appendix. A missing log where AI was used can be treated as a transparency breach. Acknowledgements go in the body as footnotes and on slides as footnotes or a spoken line. The document itself is blocked from this machine, so the wording is from search summaries of it; the six fields and the appendix rule were consistent across every source.
- **So the race engineer is built around that log, not around answers.** Its rules check needs no model: the evaluator's verdict said in plain words with the clause, the points and the fix, sorted by what costs most. Its questions go to one server route that hands claude-opus-5 the ruleset as data, the car's numbers and the verdict, and nothing else; the answer is structured, must cite clauses, and must say when the rules provided do not cover the question. Every answer is logged before it is shown and labelled a draft; the person records how they used it, how they checked it and who checked it; Team exports the log as CSV in the official seven-column order. A test proves the prompt can never contain a word of chat or a check-in.
- **Without a key it says so.** This machine has none, so the model path has been exercised only as far as the route's "not configured" answer and the SDK accepting the request shape. The first live call is Alex's to make, with an `ANTHROPIC_API_KEY` in the server settings, and the check works either way. One dependency was added for it, `@anthropic-ai/sdk`, which the spec's AI section commits to.
- **Instagram cannot simply be "checked out by agents".** Account figures come only through the platform's Graph API, which wants a professional account, a developer app that has passed the platform's review, and at least 100 followers before some metrics report at all; it keeps account metrics for 90 days and has been retiring metrics since early 2025. That is a week of set-up and an app review for a school team, so the Marketing screen runs on the figures a team already has, typed in from the app's own Insights screen or imported from its export, and the connect switch is on screen, disabled, with that explanation beside it rather than a promise.
- **What marketing is judged on is what the screen is built around.** Enterprise judges read a plan by phase (awareness, engagement, sponsorship, the event), evidence that the team is known, sponsorship raised and every promise to a sponsor kept, and the pit display. So: objectives by phase with a measure each, a channel's week-by-week figures with a hand-drawn follower chart against the target, a content calendar whose posts also appear on the team calendar, what kind of post earns its reach, cadence against the promise, and what each sponsor is owed from the obligations in Money. Every insight is arithmetic on those numbers, in one file, so a student can check it by hand.
- **The 3D view opens on the outside.** A car is a car first; what sits under the skin is hidden until you ask. Inside turns the bodywork glassy so the cartridge housing, ballast, axles and guides show through and can be clicked. Which parts count as internal is decided by name, so a team's own export gets the same treatment.
- **Every part carries where it is, who has it and what is next.** Designed, made, fitted, tested, set on the part and read off a board beside the viewer with a progress figure. It is what somebody without the CAD opens the viewer to find out. The store's persist call names its keys, and the new one was not on the list until a reload lost the first edit, which is what a reload test is for.
- **The month grid follows you.** At desktop widths it is pinned while the agenda scrolls, so the day you are reading is beside the grid it belongs to. The viewer panel is capped and pinned for the same reason: with a long rail beside it, an unbounded canvas centred the car below the fold.

## 2026-09-21 · The site audit: what was already fine, what was not, and what was fixed

Alex: "remove horizontal scroll, find broken links, add mobile menu, add a favicon, fix page titles, add meta desc, fix footer links, custom 404 page, copyright year, compress images, fix broken buttons, success messages, error messages, remove placeholder text, remove unused navigation, fix mobile overflow, clickable logo, clickable number, clickable email, mobile optimise."

- **Audited, not assumed.** A crawler opened every route at 1280, 390, 360 and 320 px and recorded titles, descriptions, icons, overflow with the offending element, every link, every image, `mailto:` and `tel:` counts, years, placeholder words and console errors; a second script clicked all 232 enabled buttons on every screen and listed the ones that changed nothing; a third measured every tap target. The fixes below are the findings, and the "already fine" list is as much a result as the fixes.
- **Already fine, with evidence:** no horizontal overflow on any route at any width down to 320 px; the landing already had a working mobile menu (button visible at 390, desktop links hidden, tap expands); a favicon (`/icon.svg`) on every page; a meta description on every page; no images at all, so nothing to compress; no placeholder copy on screen except one; the logo already a link on every page; success and error states already on the beta form and the sign-in form.
- **Broken links: two.** `/privacy` and `/terms` were linked from sign-in and Settings and did not exist. They exist now, written from how the product actually works today, in plain English, marked as a beta draft nobody has reviewed. That is honest text, not placeholder text, and ticket T39 stays open for the review.
- **Titles.** Every preview screen was titled "Pit Wall". They carry their section and its one-line blurb now, the way the signed-in app already did.
- **A 404 with two ways out**, a copyright line with the year from the clock, and iOS and PNG icons from the brand folder that already had them.
- **The landing did not hydrate cleanly.** Region names for the beta form were computed inside a component that renders on both sides, and Node's ICU spells a few of them differently from Chrome's ("Palestinian Territories" against "Palestine"), so React logged a text mismatch on every visit. They are computed once, on the server, and handed down.
- **Twelve dead buttons.** "New version", "Compare", "Add sponsor", "Add evidence", "Catch me up", "Invite a teacher", "Share", "Regenerate", "Save changes", "Add blackout", "Delete my account", and the weeks on Today's season strip. Each does what its label says now, through one small dialog component so they all behave the same, with a message either way: a required field says which one, a bad email is refused, a blackout that ends before it starts is refused, and success is a toast naming what happened. "Catch me up" is the spec's A7 without the model: the unread messages compacted, mentions of you first. "Delete my account" confirms and then says plainly that the sample workspace has no account and the beta cannot delete one yet.
- **The one placeholder on screen** was `teacher@example.com` on Team. Teacher invites are real state now, with an empty state when there are none.
- **Addresses are tappable** wherever one is shown. There is no phone number anywhere on the site, so there is nothing to make dialable, and the product's own contact address is still owner item O4.
- **Touch targets.** Tabs were 28 px tall and small buttons 24 px. On touch screens everything tappable now reaches 40 px: buttons and laid-out links grow to it, and links inside running text get the reach from padding so nothing moves.
- **Inside the product the mark goes to Today**, not to the marketing page.

## 2026-09-21 · Twenty tells of a generated site: which were here, and what changed

Alex sent a checklist of twenty things that make an app look machine-made and asked for the ones that applied to be removed. Each was checked against the built site with a browser and a grep, not by feel, and the "not here" findings are recorded with their evidence because they are the larger half of the answer.

- **Present, and removed.** The badge above the headline (two of them, one on the hero and one on the product heading) and the coloured accent word inside the headline, plus the two-tone section heading that was the same trick in a second place. Arrow icons on every button and link on the landing, and plus, compare and sparkle icons in front of labels that were always visible in the workspace; an icon now appears only where it carries meaning on its own, on an icon-only button or where the label hides at small widths, and the two "open the workspace" buttons keep their one arrow. The fade-in on scroll: the last panel of the landing is simply there when you arrive, and the two reveal helpers that did the fading are gone with it. Stock hover fades from the component library, where a button faded to 90 percent opacity: hovers are now solid colours, named as tokens next to the colours they belong to, and the close buttons on dialogs and sheets change colour rather than opacity. A film-grain utility that nothing used. Two cards with a coloured border for decoration, the reminder band on the calendar and the answer box in the rules engineer; the bell and the text carry the meaning, so both sit on the ordinary panel now. One low-contrast spot, the today circle on the month grid at 2.75 to 1; dark ink on the brand blue reads at 5.7 to 1, and the contrast sweep now passes on every screen.
- **Not here, with evidence.** No purple-to-blue gradient anywhere (the only purple is the fourth categorical chart colour, which is a hue, not a gradient); no gradient text; no emoji and no exclamation marks in the copy, which the messages file already forbids; the faces are Manrope and JetBrains Mono, not Inter and not the serif pairing on the list; no glass cards (the only blur is 2 px behind three sticky bars at 95 percent, which is there so the bar is readable while content scrolls under it); no row of three icon boxes; no cursor-following light; section spacing measures one 27 px gap on every screen; em dashes appear only inside code comments; no serif italics; and the copy is specific to the work ("Book the CNC slot for body v4") rather than generic.
- **Left alone on purpose.** The first-use notice on the rules engineer and the example-ruleset banner are callouts with a reason to stand out, so they keep their tone. The mock workspace on the landing keeps its check and circle marks because they are the task states, not decoration.
- **Dead code went with it.** The earlier landing (its intro, flow field, sections, ui pieces and screen mockups) had been unreachable since the refined landing replaced it. Twenty files nobody could open are deleted, and the test suite, which never referenced them, is unchanged at 120 tests.

## 2026-09-21 · The static preview hydrated against its file name

Found while packaging the site as a file: every workspace page in the static preview, published and zipped, threw a React hydration error on open, and had since at least the previous version (the previous commit was rebuilt in a worktree and showed the same error on every workspace page). React recovers from that by rendering the page again on the client, so nothing looked broken, but the recovery lost two things the server had drawn: the "Local preview" notice and the lit item in the navigation.

- **Cause.** Next reads the initial path from the address bar. The server rendered `/preview/today`; the file is opened as `workspace-today.html`, so the client believed it was not in the preview and that no section was current, and the markup disagreed with the server's.
- **Fix.** The navigation wrapper that already maps preview routes onto app routes now also reads a snapshot file name as the preview route it was captured from, in one function with unit tests. The snapshot keeps its rewritten links because a clean hydration leaves attributes alone.
- **Guard.** The snapshot check opens Today beside the viewer and fails on a hydration error, a missing notice or no active item, so a page that stops matching its own markup cannot be published again.
- **Evidence after the fix:** every page clean from disk and over a local server, the walk from the landing into the workspace clean, the checker passing.

## 2026-09-21 · Design skills from taste-skill

Alex ran `npx skills add Leonxlnx/taste-skill`. Thirteen skills landed in `.claude/skills/` with a lockfile; they were read before being committed and contain design guidance only, no commands that fetch or send anything. Several of them push the other way from decisions already taken here (grain, scroll-triggered motion, placeholder photography, installing design-system packages), so `CLAUDE.md` now says the project's own rules win where they disagree.

Later the same day Alex added `emilkowalski/skills`: thirteen more, read the same way. These are motion and polish guidance from the author of the toast and drawer libraries, and they pull in the same direction as `docs/DESIGN.md`: ask whether something should animate at all, keep UI motion under 300 ms, `ease-out` on entrances, transform and opacity only, reduced motion shipped with the animation. `CLAUDE.md` names which to reach for.

## 2026-09-21 · The Playwright MCP server, one config for two machines

Alex ran `claude mcp add playwright npx @playwright/mcp@latest`. Registered at project scope so it lives in the repo, then tested over stdio: the server starts and lists 25 tools, but the README command as is cannot open a page in the cloud container, because the server defaults to Google Chrome, which is not installed there, and then to a sandbox the container cannot provide. The same command works untouched on a computer with Chrome. Rather than commit a path that exists on one machine and not the other, `.mcp.json` runs a ten-line launcher that passes the container's Chromium, headless and unsandboxed, only when that Chromium exists, and otherwise runs the plain command. Through the launcher, in the container, the server opened the workspace and the 3D viewer reported its triangle count, so software WebGL works there too.

## 2026-09-21 · White, in the footsteps of the product companies

Alex: "make the website a white colour, not blue because it looks vibecoded, we need it to look expensive and well built/maintained, follow the footsteps of big companies in this sphere and take inspiration from it, creating some good animations, creating some good ui, by using the newly installed skills."

- **Where the look comes from.** The design descriptions of Linear, Notion, Vercel, Stripe, Airtable and Apple (from the awesome-design-md collection cloned in this workspace) were read for what they share on a light canvas: white or near-white ground, one near-black ink for primary actions (Vercel, Airtable), warm-neutral greys, hairline borders instead of shadows for cards, stacked small shadows where something floats (Vercel), display type at weight 600 and never heavier with tight tracking, 8 px buttons in the product and pills only for marketing calls to action, the product itself as the hero (Linear, Notion). That is the system now, in `docs/DESIGN.md` §1.
- **The team's colour paints the marks, not the buttons.** Before, picking a team colour recoloured every primary button. Now buttons are always ink and the accent shows on the badge, today, the current week and progress, which is how the reference products keep a coloured brand from colouring the whole interface. The default accent is graphite, so the sample workspace is monochrome; eight coloured accents remain, each retuned to clear 4.5:1 on white.
- **Type.** Geist and Geist Mono replace Manrope and JetBrains Mono: one geometric family for reading and a matching mono for numbers, the pairing the taste skill recommends and the one the developer-platform references use. Loaded through `next/font`, self-hosted at build.
- **Motion by the standards, not by taste.** The `animate` and `review-animations` skills set the rules: the first question is whether something should animate at all; entrances `ease-out` on a strong curve, movement `ease-in-out`, drawers on the iOS curve; transform and opacity only; product motion under 300 ms; every button answers a press with a 0.98 scale; reduced motion means fewer and gentler, not none. Applied: strong curves as the default transition tokens, named transition properties instead of `transition-all`, a 0.98 press on every button, dialogs at 200 ms and drawers at 300 in and 200 out, the page transition on a full transform string so it runs off the main thread, nothing exiting with `ease-in`. The dead marketing motion in the stylesheet (parallax, reveal, intro, rise, marquee, glass, glows, gradients) went with it.
- **Phones.** From `mobile-native`: no tap highlight, no font inflation in landscape, `touch-action: manipulation` and no text selection on controls, 16 px fields on touch screens, a white `theme-color`, the keyboard resizing the layout viewport.
- **The public site leads with the product.** A two-line headline, one sentence, one ink call to action and one quiet one, then the workspace itself in a frame with a stacked shadow, walking through three screens on its own until touched, with a pause. Below it, four honest fragments of the product (calendar, versions, rules, money) in an uneven grid, then the early-access form on a soft panel, then the footer. The copy lives in `src/messages/en.json` under `site`, which the previous landing's inline strings never did. Everything arrives once, top to bottom, and then holds still.
- **Contrast is measured, not assumed.** Muted text is #66665F (5.8:1 on white); the status colours and the four chart hues were deepened until each clears 4.5:1; the sweep passes on every screen.
