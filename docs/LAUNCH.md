# SubOne: launch audit and roadmap

24 September 2026. What is done, what it still needs before a public launch, what can come after, how the product brings a team back every day, and how it makes money. Written for Alex; the competition is not named here, as elsewhere in the product.

## The short answer

**Ready.** A team can sign up, make a team, invite its members and a teacher, plan its season from the playbook, and run it every day: Today, the board, sessions on the car, the build part by part, versions, aero, friction, mass, the rules check, the workshop, race time, sponsors, budget, marketing, portfolio evidence and chat. Everything a team does is saved to the database and kept in step across its devices. Pro can be bought by the teacher, and appears exactly where a team first needs it.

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
| A new team | Starts blank with its people, channels, budget lines and portfolio checklists. Today leads with "Plan the season first", and the playbook plans the season backwards from the event date. | Done |
| Today | Next move with why it matters, Since you were last here, The team today, due tomorrow, the week's milestones, who is waiting on you, the car card, race time, the week, getting started, the check-in, warnings, the trail. | Done |
| Plan | Calendar, playbook with setup, Gantt timeline, board, workload, risks with warnings that become tasks. | Done |
| Car | Build (parts, stages, owners, sessions, mass budget, weighings, cars), versions with editable figures and targets, aero (drag figures per version, priced in race seconds), 3D viewer (compare, explode, sponsors, length/width/height), spec check (a measured car or CAD, saved rule by rule with who checked, pre-event list, drawings and renders with a separate checker), workshop (bookings that refuse clashes, machining runs that file failures in the handbook). | Done; 3D uploads are per browser (section 4) |
| Race | Time to find, what each change is worth, what-if, track days with conditions, CSV import from timing gear, edit and delete runs, friction from roll-downs, spin tests, start lights and starters. | Done |
| Money, marketing, portfolio | Sponsors and obligations, budget with receipts, marketing plan and posts, evidence tagged to checklist items, the checklist. | Done; evidence has no photo upload yet |
| Chat | Channels, threads on tasks and versions, slash commands, unread counts per person. | Done, at ten-second freshness; live chat is an update |
| Settings | Profile, blackouts, quiet hours, notification choices (kept in this browser), a preview of the weekly email, leave team, delete account. | Done |
| Paying for Pro | Plans per team written only by the payment webhook, checkout for the teacher, the billing portal, invoice requests from schools, each paid feature gated where it is needed. | Done; needs the Stripe account |
| Race engineer (AI) | Rules questions answered with the clause, labelled as AI, logged as the person who asked, counted per team per month against the plan. | Done for rules questions; the other AI features are later updates |
| The site | Front page with the live car, pricing, guide, privacy and terms (drafts), the sample workspace at /preview, early-access form, a self-contained snapshot for sharing. | Done |
| Tests | 258 unit and component tests. 27 database tests of every access rule, run against Postgres. The sync engine is tested against a fake server. | Green |

## 2. The daily process

The product is built to be opened once a day for a reason, not out of habit or guilt. The research behind it is in `docs/research/daily-use.md`.

**The loop, for a student.**

1. **Open it.** "Since you were last here" lists what the team did while you were away, with what touches your own work first.
2. **See the team.** "The team today" is the stand-up nobody has to hold. It shows who is stuck (first, with a Help button), who is on the car now and what they mean to finish, and what was parked since yesterday with the next step.
3. **One next move.** Today opens with a single task, why it matters and what done looks like. Never a wall of everything.
4. **Work on the car.** Start a session with "by the end of this session I will". This one sentence is the best-evidenced lever in the research.
5. **Park it.** Write down what you did, the next step and anything you are stuck on. That note is the next person's handover, and a session left running for three hours asks to be parked.
6. **The week.** The check-in starts from the work already logged. The weekly email sums up your week, what is next for you, and the team's runs, build and deadlines.

**For a manager.** They also get the attention strip (overdue, due this week, blocked, nobody's) with "Hand out work", warnings that turn into tasks, and the team's workload.

**For a teacher.** A read-only view of the plan, the car, the money and the portfolio, and the weekly email with progress and check-in counts. They never see chat or check-in text. The teacher is also who pays (section 3).

**What it will not do.** No streaks, points, badges or leaderboards. No notifications designed to bring someone back. No "you are falling behind". Quiet hours are respected. These backfire with teenagers, and the UK Children's Code rules out reward loops that extend use.

**Knowing it works, without trackers.** The database already holds what is needed, counted per team rather than per person:

- days in a week with a saved change (`workspace_entities.updated_at`);
- sessions parked (`buildLog`);
- runs logged (`trackRuns`);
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
  - a rate limit on the routes that write (`/api/workspace`, the team actions, invoice requests);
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
- **Search and install.** Done this round: `robots.txt` (the workspace and sign-in paths kept out), a sitemap of the public pages and the install manifest. Once the domain is set, give `NEXT_PUBLIC_SITE_URL`. Still to do: a Lighthouse pass on the front page and Today, and the offline composer (T38).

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

## 6. Release train

An update every two weeks. Each pairs one engineering feature with one cosmetic pass, and says what is new in the product itself, so a returning team sees the change.

| Update | Engineering | Cosmetic pass |
|---|---|---|
| 1 · The weekly email | Digest sending (composer and preview are done): server-kept notification choices, opt-in for students, a Sunday cron, quiet hours respected, the teacher's version | Email template in the product's type; Settings spacing |
| 2 · Judge-ready packs | PDF exports (T23): Gantt, RACI, risks, budget, status history, lessons, AI log. The export firewall test, and Pro after the first pack | Portfolio screen: covers, page previews |
| 3 · Live chat | Realtime messages and presence; push notifications with quiet hours; mentions | Chat: grouping by day, reactions |
| 4 · CAD in | STEP conversion and Onshape pull; shared 3D storage if not done before launch | Viewer: materials, lighting presets |
| 5 · The engineer, wider | A4 test-data summary, A5 portfolio gaps | Race screen charts |
| 6 · Race day | Pit display mode; offline logging at the track | Start lights and timing screens |

**Cosmetic passes held back on purpose.** Each keeps to `docs/DESIGN.md`: white, no gradients, motion only where it shows what changed.

- Motion review across the workspace with the installed animation skills.
- Chart polish.
- Onboarding screens.
- Team look (colours and mark).
- Empty states in the team's own words.
- The marketing page's later sections.

## 7. This round

Committed on `claude/workspace`:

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
