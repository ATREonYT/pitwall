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
| Radius | 14 px base (`--radius: 0.875rem`); cards and windows 24 px, pills for marketing buttons and the phone bar. |
| Type | Geist Sans for UI and body, Saira Bold for display lines (sentence case, tight tracking), Geist Mono for every number and label. |
| Motion | `motion` for reveals, word-by-word headlines, lifts, layout moves and counters; CSS scroll-driven shrink on the hero; a breathing SVG ribbon; a CSS-timed intro splash once per session. Everything off under reduced motion. |
| Copy | One line per section. The product screens do the explaining. No exclamation marks, no emoji. |
| Logo | The pit board mark in blue; lockups regenerated in Saira Bold (`public/brand`). |

## Research: what the best workspace does well (Linear, 18 Sep)

Sources: Linear's own write-up of its UI redesign, the 925 Studios breakdown of why every SaaS team copies Linear, and the community design-system notes for linear.app. What transfers to Pit Wall:

1. **A command menu on ⌘K** with every section and action reachable by keyboard, plus "g then a letter" to jump. Ours: `src/components/workspace/command-palette.tsx`.
2. **Rows, not cards.** Content panels sit edge to edge; hairlines separate, whitespace does not. Ours: `Row`, `Section`, `StatStrip` in `src/components/workspace`.
3. **One row rhythm.** Lists, tables and forms share a 40 px row (48 px for two lines). Ours: `Row` sizes.
4. **Headers recede.** A slim view header with the title, underline tabs and actions; the rows carry the weight. Ours: `PageHeader`, `ViewTabs`.
5. **Muted surfaces, one accent, status by shape.** Small status circles, three-bar priority, tiny pills; colour never alone. Ours: `StatusIcon`, `PriorityBars`, `Pill`.
6. **Zero-latency feel.** Optimistic updates and no spinners on the common path. Ours: the task tick; the rest arrives with the tickets.

## Done in the 18 Sep passes

- Foundation: tokens, radius, fonts, motion primitives (`src/components/motion`), signal gradient, dot grid, glow.
- Landing, first pass: pill navbar, hero with the Today window over a flow field, three product shots, AI log, tiers, form.
- Landing, reference pass (current): intro splash; slim uppercase nav; full-viewport black hero card with the blue ribbon, "LESS CHASING. MORE MAKING." and one pill button, shrinking away as you scroll; then panels that overlap each other on rounded tops: Today (window), Plan (planner plus four light cards with a blue hover fill), Car (versions and spec side by side), a white statement panel for the AI stance with a two-colour sentence, Free for teams as an editorial list, the beta form over the ribbon, and a footer that ends on the wordmark as wide as the page. Every user-facing headline is one line.
- Workspace, first pass: inset rounded shell, floating pill bottom bar, a Today screen of cards.
- Workspace, Linear pass (current): the card language is gone. Every screen from SPEC §4 now exists as rows, hairlines, inline stat strips and underline tabs, with example data marked in the header: Today; Plan with Timeline (SVG Gantt with buffers, critical path and the today line), Board, Workload and Risks; Car with Versions, a 3D viewer placeholder with the real numbers, a live Spec check running the example ruleset through `src/lib/spec/evaluate.ts`, and the Workshop calendar with machining runs; Money with the sponsors kanban and the budget table; Portfolio with the evidence feed, the checklist per portfolio and the exports list; Chat with channels, threads, DMs and a composer; Team with the invite code, members and teacher access; Settings with profile, blackouts, quiet hours and notifications. A command menu on ⌘K and "g" sequences.
- Landing, crispness pass: bolder display weight, sharper ribbon with a specular highlight over the glow, film grain on the hero, 32 px panel corners, the four light cards replaced by four bold words, and the beta form as underlined fields with no box.
- Removed: the penalty numbers list, marquees, timing board, FAQ, illustrations, lights sequence. They can come back as demos later if wanted.

## Next passes (pick from here)

1. Second look at the reference: their panels truly pin and stack (ours overlap in flow so tall panels stay reachable); a JS-driven stack that pins only panels that fit is the next refinement. Also: real product video in the hero, cursor details, and the hover fill on more elements.
2. Landing demos from the spec: the 3D "newest addition" viewer (T16, T18) and the client-side spec check (T14), both as product windows like the hero.
3. Wire the screens to data in ticket order (T3 to T24): the components take typed props today and the example loaders are the only thing to replace. Drag on the board and the timeline, the real 3D viewer, and exports remain their tickets.
4. A `/preview` gallery of every screen so design reviews do not need a signed-in account.
5. Login and onboarding polished to the new language (they inherit the tokens already).
6. Lighthouse pass on mobile (target 85 or better) with the canvas and motion lazy where it helps.
7. Privacy and terms pages in the same type and rhythm.

## Not decided yet

- Whether the flow field stays or gives way to real product video.
- Product name (O1). The mark survives a rename; the wordmark files need one regeneration.
