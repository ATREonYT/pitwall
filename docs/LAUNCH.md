# SubOne: launch audit and roadmap

24 September 2026, updated 25 September with the research round and 27 September with two review rounds (section 7). What is done, what it still needs before a public launch, what can come after, how the product brings a team back every day, and how it makes money. Written for Alex; the competition is not named here, as elsewhere in the product.

## The short answer

**Ready.** A team can sign up, make a team, invite its members and a teacher, plan its season from the playbook, and run it every day: Today, the board, sessions on the car, the build part by part, versions, aero, friction, mass, the rules check against its own class's rules, the workshop, race time, the judged talk and interviews, the stand, sponsors, budget, marketing, portfolio evidence and chat. Everything a team does is saved to the database and kept in step across its devices. Pro can be bought by the teacher, and appears exactly where a team first needs it.

**The research round.** A study of how the cars are built, marketed and kept on schedule (the report is in the City-boy repository, `reports/`) found that the rules check used one figure for every team, and that the judged talk, the stand and the team's identity, 220 of 1,000 points at the last international final, had no home. Both are fixed; section 7 lists the work, and section 5 the findings held for updates.

**Before launch.** Configuration rather than code, mostly: the Supabase project, Stripe, email, the legal pages, a domain, and one end-to-end run on the real services. Four pieces of code are also needed:

- 3D files shared through storage.
- The AI log read from the server.
- Photos on evidence.
- A rate limit on the routes that write.

The full list is in section 4.

**After launch.** A release train of updates every two weeks, each pairing one engineering feature with a cosmetic pass. The first four:

1. The weekly digest by email.
2. Judge-ready PDF packs, which are also Pro's fourth paid moment.
3. Live chat.
4. CAD straight from STEP and Onshape.

Cosmetic polish is held back for these updates on purpose. Section 6.

## 1. What is done

| Area | What works now | State |
|---|---|---|
| Accounts and teams | Magic link sign-in, create or join a team with a six-character code, several teams per person, the active team in the top bar. A new invite code on request. Teacher invites by link (once, for that address, for thirty days). Roles changed, members removed, leaving a team. A team never loses its last manager. Account deletion. | Done; needs the live Supabase project |
| The team's data | Every task, run, part and message is its own record in the database. It is saved under a second after a change and brought in from teammates every ten seconds. Day counts stay true across days. Teachers never receive chat or check-ins, and direct messages stay between the two people in them. A dropped connection keeps changes and sends them later. | Done |
| A new team | Starts blank with its people, channels, budget lines and portfolio checklists, and goes straight into its first five minutes: the event and class, one teammate in, the car (its own or the sample), the season plan drawn back from the event, the plan's first step, and Today as the team sees it. | Done |
| Today | Next move with why it matters, Since you were last here, The team today, due tomorrow, the week's milestones, who is waiting on you, the car card, race time, the week, getting started, the check-in, warnings, the trail. | Done |
| Plan | Calendar, playbook with setup, Gantt timeline, board, workload, risks with warnings that become tasks. | Done |
| Car | Build (parts, stages, owners, sessions, mass budget, weighings, cars), versions with editable figures and targets, aero (drag figures per version, priced in race seconds), 3D viewer (compare, explode, sponsors, length/width/height), workshop (bookings that refuse clashes, machining runs that file failures in the handbook). The rules check runs against the team's class and season: five rule sets, each value editable to match the team's own copy and confirmed against it, a scrutineer's sheet for cars A and B with a predicted score, near-limit warnings and a ballast calculator, saved rule by rule with who checked. | Done; every rule value is unverified until a team confirms it (O3); 3D uploads are per browser (section 4) |
| Race | Time to find, what each change is worth, what-if, track days with conditions, CSV import from timing gear with cartridge masses, edit and delete runs, whether a new version is quicker than the cartridges' scatter, friction from roll-downs, spin tests, start lights and starters, the wheel change against the clock. | Done |
| Pitch | The judged talk as an outline covering every judged area, with speakers and times against the limit, a run-through timer part by part and every run-through kept with its feedback; the interview questions with owners, prompts and practice; the stand run like a second build with its frame, cost and packing list; the team's colours, type and a check that everything follows them. The last run-through and the next question to practise are on Today. | Done |
| Money, marketing, portfolio | Sponsors and obligations, support in kind priced and totalled next to cash, budget with receipts, marketing plan and posts with their figures and reach past followers, evidence tagged to checklist items, the checklist, page limits from the team's rules, the submission date. | Done; evidence has no photo upload yet |
| Chat | Channels, threads on tasks and versions, slash commands, unread counts per person. | Done, at ten-second freshness; live chat is an update |
| Settings | Profile, blackouts, quiet hours, notification choices (kept in this browser), a preview of the weekly email, leave team, delete account. | Done |
| Paying for Pro | Plans per team written only by the payment webhook, checkout for the teacher, the billing portal, invoice requests from schools, each paid feature gated where it is needed. | Done; needs the Stripe account |
| Race engineer (AI) | Rules questions answered with the clause, labelled as AI, logged as the person who asked, counted per team per month against the plan. | Done for rules questions; the other AI features are later updates |
| The site | Front page with the live car, pricing, guide, privacy and terms (drafts), the sample workspace at /preview, early-access form, a self-contained snapshot for sharing. | Done |
| Team | The roster with each person's load and check-ins, the five jobs every team has with a holder and a backup for each and the gaps named, invite code, teacher invites, the handbook, the AI log. | Done |
| Working together | Comments on tasks, parts, versions and runs, in threads; comments pinned to a point on the 3D car; @ names that ask the person on Today until they answer; a comment made into a task. Who else is in the workspace and what they have open. A history on each thing: what changed, who changed it and why. Mentors, like teachers, read everything but the chat and write only comments. | Done, at ten-second freshness |
| Connected work | Each task, part, run and version links to what it touches: the version that changed a part, its best run and the time it gained, then the tasks, comments, evidence and handbook pages about it. | Done |
| Sharing | Team → Share: a public page and a private review link for a judge or a teacher, each working only once a teacher or mentor approves it, and cut by the server to the work (no names, photos, chat, money or contacts); the weekly update, a report for each pledged sponsor, and the race card as a picture. | Done; needs the live database |
| Tests | 464 unit, component and database tests. 36 of them test every access rule against Postgres. The sync engine is tested against a fake server. The offline copy is checked end to end, the first run and a shared page included. | Green |

## 2. The daily process

The product is built to be opened once a day for a reason, not out of habit or guilt. The research behind it is in `docs/research/daily-use.md`.

**The loop, for a student.**

1. **Open it.** "Since you were last here" lists what the team did while you were away, with what touches your own work first.
2. **See the team.** "The team today" is the stand-up nobody has to hold. It shows who is stuck (first, with a Help button), who is on the car now and what they mean to finish, and what was parked since yesterday with the next step.
3. **One next move.** Today opens with a single task, why it matters and what done looks like. Never a wall of everything.
4. **Work on the car.** Start a session with "by the end of this session I will". This one sentence is the best-evidenced lever in the research.
5. **Park it.** Write down what you did, the next step and anything you are stuck on. That note is the next person's handover, and a session left running for three hours asks to be parked.
6. **The week.** The check-in starts from the work already logged. The weekly email sums up your week, what is next for you, and the team's runs, build and deadlines.
7. **Out loud.** Today shows the last run-through of the talk and the one question you should practise next. Five minutes answering it out loud, or a timed run-through in front of someone new, is worth more points than most evenings on the car.

**For a manager.** They also get the attention strip (overdue, due this week, blocked, nobody's) with "Hand out work", warnings that turn into tasks, and the team's workload.

**For a teacher.** A read-only view of the plan, the car, the money and the portfolio, and the weekly email with progress and check-in counts. They never see chat or check-in text. The teacher is also who pays (section 3).

**What it will not do.** No streaks, points, badges or leaderboards. No notifications designed to bring someone back. No "you are falling behind". Quiet hours are respected. These backfire with teenagers, and the UK Children's Code rules out reward loops that extend use.

**Knowing it works, without trackers.** The database already holds what is needed, counted per team rather than per person:

- days in a week with a saved change (`workspace_entities.updated_at`);
- sessions parked (`buildLog`);
- runs logged (`trackRuns`);
- run-throughs timed and questions practised (`rehearsals`, `questions`);
- questions asked (`ai_log`).

A weekly SQL query over those is enough for the beta. No analytics SDK, no pixels.

## 3. How SubOne makes money

**Free runs a whole season.** It includes:

- the plan, board, Today and sessions;
- chat, the build, sponsors and budget;
- the portfolio and checklist;
- the newest three car versions in 3D;
- the top race lever;
- ten race engineer questions a month;
- the first judge-ready pack.

Nothing a team made is ever locked away: older versions keep their figures, and a plain-text export is always free.

**Pro is per team.** It covers every member, at £9 a month or £69 a school year (placeholders; the checkout charges whatever the Stripe price says).

**Where a team first meets Pro.** Always at a moment of need, after the product has already earned its place, never at sign-up:

| Moment | Where | Free | Pro | Why it lands then |
|---|---|---|---|---|
| The fourth version of the car | Car → 3D viewer and Versions | The newest three open in 3D; older ones keep their data | Every version in 3D | By v4 a team is invested in its own history |
| Comparing any two versions | Car → Compare | Newest against the one before | Any pair | Arguing with the portfolio's "why we changed it" |
| Where the time is | Race → Time | The top lever with its worth | Every lever ranked, the starter swap | The hundredths matter once runs are being logged |
| What if | Race → What if | See that it exists | Try mass, drag and friction changes before making them | Before cutting material or buying parts |
| The race engineer | Car → Spec check | Ten questions a month | Two hundred | When scrutineering is close |
| Judge-ready packs | Portfolio → Exports | The first pack | Every pack | Portfolio deadline (arrives with update 2) |

**Who buys.** Only an adult pays: the teacher on the team.

- **Students** are told plainly what Pro is. They are never asked to persuade anyone, which UK consumer law forbids directing at children.
- **Teachers** confirm they are an adult paying for the school or team before checkout, and card details are taken on Stripe's own page.
- **Schools** that need an invoice ask from the same dialog. The request is stored and answered by hand.
- **No countdown trial.** The sample workspace has a Free/Pro switch so anyone can see what Pro does.

**Switching it on.** In Stripe:

1. Create one product with two recurring prices (monthly and yearly).
2. Add a webhook to `/api/billing/webhook` for these events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`
3. Turn on the customer portal.
4. Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY` and `STRIPE_PRICE_YEARLY`.

Until they are set, every payment button says payment is not switched on yet.

**One cost to decide.** The race engineer runs on Claude Opus 5 ($5 in, $25 out per million tokens). The spec names the cheapest Haiku-class model (Claude Haiku 4.5, $1 and $5).

- **Assumption:** a rules question uses about 5,000 tokens of rules and prompt, cached after the first, and 1,000 to 3,000 tokens out.
- **On Opus 5:** roughly $0.03 to $0.08 a question, so a Pro team using all two hundred questions could cost $6 to $16 a month, against a price of £9.
- **On Haiku 4.5:** about a fifth of that.

Options:

- move the engineer to Haiku 4.5 and check the answers still hold up;
- keep Opus 5 and lower Pro's ceiling (sixty a month would be safe);
- price Pro higher.

Worth measuring on twenty real questions before deciding. The engineer stays on Opus 5 until you choose.

## 4. What launch needs

### Blocking

- **Supabase project.** EU region (O2). Run the migrations in `supabase/migrations` in order. Magic link email through your own SMTP. The site URL and redirect URLs. Google or Apple sign-in if wanted (`NEXT_PUBLIC_AUTH_PROVIDERS`). Point-in-time recovery for backups.
- **Environment.**
  - Supabase: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (used by account deletion) and `DATABASE_URL` (the transaction pooler).
  - Links and email: `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `EMAIL_FROM` and `BILLING_EMAIL`.
  - The race engineer: `ANTHROPIC_API_KEY`.
  - Stripe: the four variables in section 3.
- **Shared 3D files.** A dropped model lives only in the browser that dropped it. Store uploads in Supabase Storage per team and version, so the whole team sees the same car (spec T15).
- **The AI log screen.** Answers are logged on the server now. The Team screen's log and its export still read the browser's own copy, and should read `ai_log`.
- **Evidence photos.** Evidence of type photo or file has nowhere to put the file yet. It needs a Storage bucket per team, with the same access rules.
- **Security.** Done this round:
  - security headers on every response: no sniffing, no framing by other sites, referrer policy, device permissions, and HTTPS in production;
  - error pages (`error.tsx`, `global-error.tsx`).

  Still to do:
  - a rate limit on the routes that write (`/api/workspace`, `/api/shares`, the team actions, invoice requests);
  - the database test suite run once against a staging copy of the real project.
- **Legal.** Privacy and terms are marked as drafts on the site; have them reviewed. The minimum age of 13 is stated at sign-up. Data processing agreements are needed with Supabase, Stripe, Resend and Anthropic, and the ICO registration fee paid.
- **Open questions.**
  - O1: the domain, after a trademark check.
  - O2: the Supabase region.
  - O3: re-verify the ruleset's penalty values against this year's regulations.
  - O4: the contact email.
  - Final prices.
- **One real end-to-end run**, on the live services:
  1. Sign up, create a team, invite a member.
  2. Join on a second device and plan the season.
  3. Log a run on one device and see it on the other.
  4. Invite a teacher and accept on their address.
  5. Buy Pro in Stripe's test mode and see the webhook switch it on.
  6. Delete a test account.
- **Search, sharing and install.** Done: `robots.txt` (the workspace and sign-in paths kept out), a sitemap of the public pages, the install manifest, and a share card. A link shared in a chat or social app shows `public/site/share.jpg` (redrawn by `pnpm site:graphics`) with the page's own title and description. Once the domain is set, give `NEXT_PUBLIC_SITE_URL`: the card's address is built from it, and until then shared links point at localhost. Still to do: a Lighthouse pass on the front page and Today, and the offline composer (T38).

### Soon after

- The weekly digest by email (update 1).
- Judge-ready PDF packs (update 2).
- Notification choices kept on the server rather than per browser. They are needed before the digest honours an opt-out.
- Live chat and push (update 3).

## 5. What can be done

Not needed to launch, and worth doing as the product grows:

- **More of the race engineer**, each labelled and logged like the rules questions:
  - explaining warnings (A1);
  - drafting status reports from check-ins (A2);
  - splitting a task (A3);
  - summing up test data (A4);
  - reviewing portfolio gaps without writing any of it (A5);
  - chat catch-up (A7);
  - workload suggestions (A8);
  - sponsor email drafts (A9).
- **CAD straight in.** STEP files converted in the browser (T17) and Onshape pull (T19), so a new version needs no export step.
- **A pit display mode.** Full-screen car, times and sponsors for the stand at the event.
- **School licences.** One invoice for several teams, with a school admin who sees the teams it pays for.
- **Organiser view.** Several teams of one school or region at a glance (post-v1 T42).
- **Hebrew interface** (post-v1 T43), and other languages after it.
- **Native wrapper** (post-v1 T41) once the PWA is proven.

**From the research, held for updates.** Each has a place in the release train below or is waiting for data:

- **Mock interviews** from the race engineer, built from the team's own evidence and questions, coaching rather than writing anything the team could paste into a portfolio. The natural next paid moment.
- **Sponsor return.** Each obligation linked to the post, livery or stand panel that fulfils it; a monthly cash-flow forecast with a "sponsor pays late" case; a travel budget for a second, international campaign.
- **Workshop detail.** The two machined sides as linked runs with datum, tool, stepover and post-processor; print jobs with material and outcome; outside machining with lead times; each part's source (kit, bought, team-made, sponsor-made) and the class's spares.
- **CAD into the rules.** Overall dimensions read from a STEP file into the spec check, and the organiser's envelope shown over the model.
- **Aero records** with the drag coefficient, the frontal area it used and the CFD set-up.
- **Plan.** A second campaign when a team qualifies; saved baselines so plan against actual becomes evidence; the risk register's dated history; a sustainability log; photo consent and a teacher's approval for public posts.
- **Season rollover**, carrying the handbook, sponsors, jobs and lessons into the next season.
- **Benchmarks, with consent.** Pooled and anonymised paint mass, machining times and the length of a design-make-test loop: numbers no public source has and SubOne already records.

## 6. Release train

An update every two weeks. Each pairs one engineering feature with one cosmetic pass, and says what is new in the product itself, so a returning team sees the change.

| Update | Engineering | Cosmetic pass |
|---|---|---|
| 1 · The weekly email | Digest sending (composer and preview are done): server-kept notification choices, opt-in for students, a Sunday cron, quiet hours respected, the teacher's version | Email template in the product's type; Settings spacing |
| 2 · Judge-ready packs | PDF exports (T23): Gantt, RACI, risks, budget, status history, lessons, AI log. The export firewall test, and Pro after the first pack | Portfolio screen: covers, page previews |
| 3 · Live chat | Realtime messages, comments and presence (both in, at poll freshness); push notifications with quiet hours, mentions among them | Chat: grouping by day, reactions |
| 4 · CAD in | STEP conversion and Onshape pull; shared 3D storage if not done before launch | Viewer: materials, lighting presets |
| 5 · The engineer, wider | A4 test-data summary, A5 portfolio gaps | Race screen charts |
| 6 · Race day | Pit display mode; offline logging at the track | Start lights and timing screens |
| 7 · Sponsor return | Obligations linked to what fulfils them; cash-flow forecast with a late sponsor; the travel budget | Money board and sponsor drawer |
| 8 · The interviews | Mock interviews from the race engineer (Pro), from the team's evidence and question bank | Pitch: the run-through timer full-screen |
| 9 · Workshop detail | Two-sided machining runs, print jobs, outside machining, part sources and spares | Workshop and build list |

**Cosmetic passes held back on purpose.** Each keeps to `docs/DESIGN.md`: white, no gradients, motion only where it shows what changed.

- Motion review across the workspace with the installed animation skills.
- Chart polish.
- Onboarding screens.
- Team look (colours and mark).
- Empty states in the team's own words.
- The marketing page's later sections.

## 7. This round

The second review round, 27 September. An outside review said the design had done its job and the next gains were in working together, in this order: talk beside the work, a five-minute first run with a teammate in it, the race in a line and focused sessions, real-world testing, pages to share, a teacher's view of several teams, and race-day mode. Details in DECISIONS.md.

| Commit | What |
|---|---|
| `6c0c09e` | Polish (secondary text, labels in the text face, a cobalt bar where you are, one automatic tip a visit, quicker drawers); the race in one line on Today; sessions kept in sight with photo, Stuck and Park it, and a handover the next person picks up |
| `086b657` | Comments on tasks, parts, versions and runs; pins on the 3D car; mentions on Today; mentors; who is here; each thing's history with its reasons |
| `1c7a98a` | Each thing links to what it touches, from the part to the time it gained |
| `16b3153` | A new team's first five minutes, from the event date to Today with a teammate in it |
| `179620e` | The sample cars packed to a quarter of their size; the live car fetched when wanted; the still kept on data saver and slow connections |
| `597d447` | Share: the public page and the review link, adult-approved and cut by the server to the work; the weekly update, sponsor reports and the race card |

To run before launch, from this round: the two new migrations (`20260927120000_comments_mentors_presence.sql`, `20260927140000_share_links.sql`), and on the live services, a manager asking for a public link, a teacher approving it on Today, and the page opened signed out. Still to come from the review: real-world testing of accounts, permissions, offline recovery and invitations (next); a teacher's view of several teams; race-day mode and the race engineer explaining its figures.

The review round, 27 September, from an outside review of the site and the source (details in DECISIONS.md):

- **Five places**: Today, Plan, Engineering (Build to Race), Team (Money, Marketing, Presentation, Portfolio) and More (Chat, People, Settings). Addresses unchanged. Pitch is Presentation. Tab rows that scroll show it.
- **Today is quieter**: one line for the season, the next move, at most three needs, setup until done. The race engineer is in Search and behind an Ask button.
- **Explanations behind an information mark**, the main one opening once on first use.
- **The 3D viewer shows the car at once**: a still, a bar for the file, then a fade into the live model. The offline zip asks for nothing it lacks (`pnpm snapshot:pack`).
- **A front page of four parts**, about 5,900 pixels on a phone instead of 13,100, with the questions at `/faq`.
- **Smaller**: darker muted text and no faded greys, 13 and 15 pixel workspace text, a date picker and no default owner on a new task, each country once (and only those accepted), no "Example data" on a team's own pages, more room in Engineering.

The calendar round, 25 September:

- **A calendar that can be read.**
  - The month takes the full width until a screen has room for the picked day beside it, so each day's entries can be read in the grid.
  - The key sits above the grid, and the season's weeks run down the side.
  - A short note says how the calendar works, and "How it works" brings it back.
  - A picked day takes a task, a workshop session or days off.
- **A head start for new teams.** Eight steps worth starting before the plan's own dates. Each says why, and a manager plans them in one press, with owners, for the first three weeks. The steps are on the calendar, and folded on Today in weeks 1 to 4.
- **Setting up keeps the head start.** A new team's event stays a placeholder, with no made-up dates on its calendar, until the setup sets it. A team's first setup replaces nothing it has already planned.
- **The landing car keeps its paint.** The livery reached the car through blob: fetches, which the preview's host refuses, so the live car was drawn white. Every car now decodes its livery straight from the file, and the snapshot check fails on a white car (26 September). Before that (`3d509f6`):
  - a lighter livery;
  - the upload is checked before the car shows;
  - the still picture comes back if the graphics context is lost;
  - the car is rebuilt when the context returns.

The calm round before it, 25 September, from the research into comparable apps (City-boy, `reports/Team app UX layout and monetization.md`):

- **Today in five modules.** The next move, what needs you, the season, the team, and the race engineer, in about half the height. Seventeen blocks went, including two feeds that repeated each other and four prompts that each asked to be started. "Needs you" is the only count on the screen. A new team sees its setup list where the team feed goes, with its first step already ticked.
- **Plan in four tabs.** Calendar, timeline and board are views of one Schedule tab, and each person's last view is remembered. Old links to them still work.
- **No prices for students.** A student at a Pro feature is told who manages the plan, with no button, price or countdown. Only adults see prices.
- **Letter shortcuts can be turned off** (Settings, Keyboard), as WCAG 2.1.4 asks; Ctrl+K and ⌘K always open search.

Still to build from the research's first wave, in order:

1. The navigation frame. The five places and one header layout are in (27 September); still to come are a personal block in the sidebar (Today, Inbox, My tasks) and a phone bar each person can rearrange.
2. Quiet by default for students: school hours added to the quiet hours, push only after opting in, number badges only for what needs action, and a weekly digest for teachers.
3. Chat a safeguarding lead can approve: no one-to-one adult and student threads, a log nobody can edit, and a report button. Adult approval before anything leaves the team is in for share links (27 September).
4. Every adult way to pay: the school's purchase order number on the invoice, a PDF quote, a VAT receipt, and a link a sponsor can pay; then the Schools pack (DPIA, data processing agreement, sub-processors, retention, AI statement, safeguarding, security, accessibility statement).
5. Team-level measures counted by SubOne itself: weekly active teams, activation in the first 14 days, and how often each notification is acted on or muted.

The research round before it, 25 September, committed on `claude/workspace`:

| Commit | What |
|---|---|
| `16b583f` | Rule sets by class and season, checked by the team; the spec check as a scrutineer's sheet for cars A and B, with near-limit warnings and ballast; the race engineer reads the team's own rules |
| `802aa58` | Race runs say whether a change beats the cartridges' scatter; cartridge masses on runs |
| `9614c0a` | Pitch: the judged talk, the interviews, the stand and the team's look; the talk on Today |
| `f6527a7` | Portfolio limits from the rules, the submission date, the five jobs with backups, support in kind, reach past followers |
| `df7da76` | Playbook steps link to where they are done; the wheel change against the clock |

Nothing added in this round is paid. Each is a reason to open the workspace between meetings (a run-through, a question to practise, a check before machining), and the rules check stays free because a team should never pay to stay legal.

The round before, 24 September:

| Commit | What |
|---|---|
| `96b28e0` | Free and Pro, met where they are needed: entitlements, paywalls, plan section, pricing page |
| `0e18ca6` | Engineering the team logs every day: aero, friction, mass, cars, track days, CSV import, the spec record, deliverables, receipts, the handbook |
| `0ea8483` | Catch-up, the team today, the long-session reminder, saved notification choices, the digest composer |
| `f69f854` | Each team's own workspace, saved and kept in step across the team |
| `db6ae51` | Invite code, teacher invites, roles, removal, leaving, account deletion |
| `98b5d41` | Team plans, checkout, the webhook, invoices, the counted AI allowance |

## 8. Decisions for Alex

1. **Prices.** £9 a month and £69 a year are placeholders.
2. **The race engineer's model.** Keep Opus 5 and lower Pro's question ceiling, or move to Haiku 4.5 (section 3).
3. **The digest for students: opt-in or opt-out.** Recommended: opt-in for students, opt-out for teachers.
4. **School invoices.** What a school pays for several teams.
5. **The launch blockers in section 4**: O1 to O4, and the legal review.
6. **The rule sets to ship (O3).** Five ship, all marked unverified: professional at the 2026 international final (the brief's figures, copied from version 1 of that final's rules, so a 48 g minimum), professional 2025-26 (50 g, one extract says 60 g), development 2026-27 (80 g) and 2025-26 (60 g), and entry 2025-26 (declarations only). Where no source gave a penalty or a limit the set says so and the team types it in. Check the international final's figures against its current issue before launch; a team's own confirmation overrides them either way.
7. **The next paid moment.** Mock interviews from the race engineer (update 8), since they cost model calls and come when a team already rehearses in the product.
8. **The monthly price against the pass.** At £9 a month a UK season of six months costs £54, less than the £69 pass. The research suggests about £12 a month, or keeping £9 and making the pass the default everywhere a school or sponsor pays.
9. **A "free forever" list.** Teachers trust a published list of what stays free and a promise never to move it into Pro; the backlashes at Strava, Garmin and WHOOP came from taking free things back. It is a commitment, so it is yours to make.
10. **A School or Trust tier and a sponsor link.** Several teams on one invoice, and a checkout a sponsor pays with a "software partner" certificate the team can use as sponsorship evidence. Both need a price and a yes.
