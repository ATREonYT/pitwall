# Direction

Where the look and feel is going, what is done, and what comes next. Update this at the end of every design session so we never lose the thread. Product scope still lives in `docs/SPEC.md`; this file is about how it looks, moves and reads.

## The brief (Alex, 18 Sep 2026)

- Base the look on Alex's reference recording (received 18 Sep: a dark agency site with a holographic ribbon hero, giant uppercase headlines, black rounded panels stacking over a grey page, white cards with an accent hover fill, a white statement panel with a two-colour sentence, an editorial list, pill buttons, a tiny uppercase nav, an intro splash, and a giant wordmark at the foot of the page), not one to one.
- Premium yet techy. Show, do not tell: bold lines, no paragraphs explaining the app. "Less chasing. More making." stays.
- Softer on the eyes: blue, not orange or yellow. Rounder, not blocky. More animation, more life. Better fonts, sizes and layouts. A racing feel without racing clichés.
- Discreet about the competition: people should understand who it is for, but the product never names the competition or the motorsport (Alex's rule, enforced by `src/messages/names.test.ts`).
- The workspace is something people use every day: keep the detail, lose the noise. No headaches.
- Build in passes. Do not try to finish the site in one go.

## Decisions in force

| Area | Decision |
|---|---|
| Palette | Deep navy `#0B0F17`, cards `#111622`, hairlines `#222B3B`, text `#E9EDF4`, accent blue `#5B8DEF` (as text `#8FB3FF`), cyan `#4FD1F9` only at the end of the brand gradient. Green pass, amber warn, red danger, all slightly desaturated. Full list in `docs/DESIGN.md` §1. |
| Radius | 6 px base (`--radius: 0.375rem`): controls 4 px, panels 6 px, pills only for status tags. Marketing windows keep their 24 to 32 px corners. |
| Type | Eight named roles carry the product (`page-title`, `metric-xl`, `metric`, `metric-sm`, `section-title`, `row-title`, `row-meta`, `col-head`); hierarchy is weight and colour before size. Inter everywhere you read, sentence case, tight negative tracking at display sizes. JetBrains Mono for every number, key, timestamp and micro-label (11 px uppercase, 0.08 em tracking). The wordmark is uppercase and letterspaced; the footer sets it in black italic. |
| Motion | `motion` for reveals, word-by-word headlines, lifts, layout moves and counters; CSS scroll-driven shrink on the hero; a breathing SVG ribbon; a CSS-timed intro splash once per session. Everything off under reduced motion. |
| Copy | One line per section. The product screens do the explaining. No exclamation marks, no emoji. |
| 3D | three.js, loaded only on the 3D tab. GLB, glTF, OBJ and STL read in the browser, several files at once so a glTF finds its `.bin` and an OBJ its `.mtl`; units guessed from the size, read fresh per file and correctable in one tap; parts come from the node names; changes are measured against the previous model; sponsor decals project onto the real surface. `pnpm car:fixtures && pnpm car:imports` drives ten real CAD exports through the real viewer and must stay green. |
| Charts | Hand-drawn SVG, no library. 2 px lines, ring-marked points, hairline grids with tick density set by the pixels available, one axis, the extreme labelled, a tooltip on hover. A chart states its current value and the step change above the plot and its low/high/mean below it. A threshold is a dashed line plus a faint band on the failing side. Series identity uses the four validated categorical colours in fixed order; status colours never stand in for a series, and are reserved for thresholds, today lines and deadlines. |
| Logo | The pit board mark in blue; lockups regenerated in Saira Bold (`public/brand`). A team can upload its own badge, which replaces the monogram wherever the team is named. |
| Personalisation | Eight team accents, a team badge, the team's own name and two row densities, in `useIdentity` (browser storage now, the team row at T11). Status and categorical colours are never themed. |
| Collaboration | Every visible change writes one line to the team's trail. Tasks carry comments and a nudge. The manager hands work out from one sheet. |

## Research: what the best workspace does well (Linear, 18 Sep)

Sources: Linear's own write-up of its UI redesign, the 925 Studios breakdown of why every SaaS team copies Linear, and the community design-system notes for linear.app. What transfers to Pit Wall:

1. **A command menu on ⌘K** with every section and action reachable by keyboard, plus "g then a letter" to jump. Ours: `src/components/workspace/command-palette.tsx`.
2. **Rows, not cards.** Content panels sit edge to edge; hairlines separate, whitespace does not. Ours: `Row`, `Section`, `StatStrip` in `src/components/workspace`.
3. **One row rhythm.** Lists, tables and forms share a 40 px row (48 px for two lines). Ours: `Row` sizes.
4. **Headers recede.** A slim view header with the title, underline tabs and actions; the rows carry the weight. Ours: `PageHeader`, `ViewTabs`.
5. **Muted surfaces, one accent, status by shape.** Small status circles, three-bar priority, tiny pills; colour never alone. Ours: `StatusIcon`, `PriorityBars`, `Pill`.
6. **Zero-latency feel.** Optimistic updates and no spinners on the common path. Ours: every store action (tick, status, assignee, check-in, obligations, messages) applies instantly; persistence arrives with the tickets.
7. **Everything links.** An issue key is the same everywhere and any mention of it opens the issue. Ours: task keys, drawers from any row, URL tabs and filters, version pages.

## Research: the instrument look (18 Sep, evening)

Three searches, sources cited in the session notes: (1) competitors for school racing teams (none live; the closest analogues are FTC/FRC/VEX tools such as Robolyst, Pitside, Robo Team Hub and the RoboNotebook/EngiBook notebooks; teams complain about tool sprawl, planning theatre and evidence scattered across Drive and Discord); (2) the dark "engineering instrument" workspaces (Linear, Vercel, Raycast, Grafana, PostHog, Supabase, Tailscale, F1 timing screens); (3) how portfolios are judged and how evidence tools present coverage (GitHub's contribution graph, Linear project overviews, VEX EngiBook's rubric checker). What we took:

1. **Type as instrument.** Body 13 to 14 px at a solid weight, micro-labels 11 px uppercase mono, every quantity in mono with tabular figures, big figures in the condensed face (a timing-tower habit, kept on purpose against the generic "same sans everywhere" rule).
2. **Hairlines, one hue, no fills.** Rows and chart grids on `--hairline`; controls on `--border`; the sidebar one step darker; no cards inside cards; radius 4 to 6 px.
3. **Status is a language.** Red, amber and green only mean state; the fastest lap time is violet, the way timing screens mark the best sector.
4. **Precision drawing.** Timeline with month and week bands and dates, a solid today line, hatched buffers, an outlined critical path, dependency connectors, diamonds for point milestones, a load row underneath. Risk matrix as a 5 by 5 grid. Car dimensions drawn like a drawing sheet.
5. **Rubric as the spine.** Portfolio criteria carry a None / Thin / Solid status from evidence count, a coverage map, a page budget per portfolio and "new since last export".
6. **Drag where it is the obvious gesture.** Board columns and sponsor stages, pointer-driven without a library; the grip handle keeps phone scrolling intact.

## Done in the 18 Sep passes

- Foundation: tokens, radius, fonts, motion primitives (`src/components/motion`), signal gradient, dot grid, glow.
- Landing, first pass: pill navbar, hero with the Today window over a flow field, three product shots, AI log, tiers, form.
- Landing, reference pass (current): intro splash; slim uppercase nav; full-viewport black hero card with the blue ribbon, "LESS CHASING. MORE MAKING." and one pill button, shrinking away as you scroll; then panels that overlap each other on rounded tops: Today (window), Plan (planner plus four light cards with a blue hover fill), Car (versions and spec side by side), a white statement panel for the AI stance with a two-colour sentence, Free for teams as an editorial list, the beta form over the ribbon, and a footer that ends on the wordmark as wide as the page. Every user-facing headline is one line.
- Workspace, first pass: inset rounded shell, floating pill bottom bar, a Today screen of cards.
- Workspace, Linear pass: the card language went. Every screen from SPEC §4 became rows, hairlines, inline stat strips and underline tabs, with a command menu on ⌘K and "g" sequences.
- Workspace, connected pass: one example season (`src/lib/season/example.ts`, Falcon Racing, week 6 of 14) feeds every screen through a client store (`src/lib/season/store.ts`), so the screens agree with each other and the numbers are computed, not typed in: my next three tasks, who I am blocking, the workload bars, the milestone progress, the critical path and every warning come from `src/lib/season/derive.ts` and `warnings.ts`. Every task has a key (FR-12) that is the same on Today, the board, the milestone drawer, the chat thread and the evidence feed. Rows open drawers (task, milestone, sponsor, weekly check-in, new task) instead of leaving the page; tabs and filters live in the URL (`/app/plan?tab=board&filter=unassigned`) so a warning's "Show" lands on its cause; versions have their own page (`/app/car/v/v4`) with runs, scrutineering records, evidence and the thread; the spec check starts from the chosen version's numbers and saves a dated record to it; `/task` in chat creates a real task card that opens the drawer. Ticking, status, assignee, obligations, check-ins and messages update instantly in the store; the tickets add persistence.
- Workspace, instrument pass: the "simpler and more techy" brief. Fonts back to DESIGN.md §2 (Barlow, Barlow Condensed, JetBrains Mono), 6 px radius, flat sidebar with `g` jump hints, flat phone bar, hairline rows. Today opens with the season strip (two countdowns in the display face, every week as a cell with milestone ticks, the current week lit). Plan: the timeline redrawn as an instrument (dates, today line, hatched buffers, critical path, connectors, load row with the team's capacity line), the board with drag and drop between columns plus a milestone filter and hours per column, workload as task blocks per person against the 12 h line, risks as a 5 by 5 matrix over the register. Car: three trend charts (best time, mass, drag), the fastest time in violet, a side elevation with dimension lines, a colour-keyed workshop calendar. Money: fundraising bar with received, pledged and target, a pipeline you drag, planned against actual bars. Portfolio: evidence per week heat strip, a day-grouped timeline, a coverage map and None / Thin / Solid per criterion with a gaps-only toggle, page budgets and export history. Chat: hairline day dividers, grouped messages, an accent bar on the active channel. Team: load meters per member. Charts are hand-drawn SVG primitives in `src/components/charts` with one tooltip component.
- Surface pass, from Alex's reference frames: the interface stopped drawing lines through itself. A section is now a soft rounded panel on the canvas and its rows lift on hover instead of sitting on a rule; hairlines survive only inside charts and calendars, where they are data chrome. Inter replaced Barlow and Barlow Condensed, the base radius grew to 12 px, and the glow, bloom and film grain came off the graphics. The hero visual is a chrome sweep with one specular edge and no blur, clear of the headline; the headline is sentence case with the second line in the accent; the footer ends on the wordmark in black italic caps over "Independent by design." In the workspace the sidebar sits on the darker canvas with the content in an inset rounded panel, tabs became a segmented pill, and Today opens with four counts of what still needs doing (overdue, due this week, blocked, no owner) before any list. Finished tasks stopped showing a due date, so nothing completed can read as late. The workshop calendar gained dated day headers, hour labels and a lit column for today.
- Live pass (current): the example season now rides the real calendar, so every date and countdown is honest whenever anyone opens it. The one white page is gone and the AI stance panel sits on our own dark ground. The name in the top left goes home to the landing and the landing has a button into the workspace, so the preview needs no tabs. Chat commands work: `/task`, `/decision`, `/version`, `/done`, `/assign`, `/checkin` and `/help`, with a hint menu on `/`. Team became member cards with load meters and a copyable invite code; Settings became labelled fields with hints and a proper danger zone. Money counts its figures up and draws its bars once. Sections cross-fade on a route change. Board and pipeline columns lost their containers so only the cards are surfaces.
- Landing, crispness pass: bolder display weight, sharper ribbon with a specular highlight over the glow, film grain on the hero, 32 px panel corners, the four light cards replaced by four bold words, and the beta form as underlined fields with no box.
- Removed: the penalty numbers list, marquees, timing board, FAQ, illustrations, lights sequence. They can come back as demos later if wanted.

## Next passes (pick from here)

1. Second look at the reference: their panels truly pin and stack (ours overlap in flow so tall panels stay reachable); a JS-driven stack that pins only panels that fit is the next refinement. Also: real product video in the hero, cursor details, and the hover fill on more elements.
2. Landing demos from the spec: the 3D "newest addition" viewer (T16, T18) and the client-side spec check (T14), both as product windows like the hero.
3. Wire the store to Supabase in ticket order (T3 to T24): the screens read `useSeason` and call its actions, so each ticket swaps the example seed for queries and makes the actions persist (optimistic first, then confirmed). Drag on the board and the timeline, the real 3D viewer, realtime chat and exports remain their tickets.
4. Board and timeline: reorder inside a column while dragging, drag a milestone end on the timeline (T7), a compact Gantt mode for phones, the Basecamp-style hill chart for car versions that the research suggested.
5. The landing panels are sparse between headings: the reference fills that space with product motion, so the 3D demo (T16) and the spec-check demo (T14) belong there next.
6. A `/preview` gallery of every screen so design reviews do not need a signed-in account.
7. Login and onboarding polished to the new language (they inherit the tokens already).
8. Lighthouse pass on mobile (target 85 or better) with the canvas and motion lazy where it helps.
9. Privacy and terms pages in the same type and rhythm.

## Not decided yet

- Whether the flow field stays or gives way to real product video.
- Product name (O1). The mark survives a rename; the wordmark files need one regeneration.
