# Direction

Where the look and feel is going, what is done, and what comes next. Update this at the end of every design session so we never lose the thread. Product scope still lives in `docs/SPEC.md`; this file is about how it looks, moves and reads.

## The brief (Alex, 18 Sep 2026)

- Base the look on the reference recording Alex has (not received in the build session yet; re-attach it), not one to one.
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
| Motion | `motion` for reveals, staggers, lifts, layout moves and counters. CSS for the marquee-type effects. Canvas for the wind-tunnel flow. Everything off under reduced motion. Nothing loops for decoration except the flow field, which pauses off-screen. |
| Copy | One line per section. The product screens do the explaining. No exclamation marks, no emoji. |
| Logo | The pit board mark in blue; lockups regenerated in Saira Bold (`public/brand`). |

## Done in the 18 Sep pass

- Foundation: tokens, radius, fonts, motion primitives (`src/components/motion`), signal gradient, dot grid, glow.
- Landing: pill navbar, hero with two lines and the live Today screen inside a product window over the flow field, three product shots (plan, versions, spec), the AI log panel, three free tiers, the beta form, a quiet footer.
- Workspace: inset rounded shell, floating pill bottom bar on phones, and a real Today screen (countdown, animated task list, blocking, check-in, warnings, chat) fed by example data until T4 and T5 land.
- Removed: the penalty numbers list, marquees, timing board, FAQ, illustrations, lights sequence. They can come back as demos later if wanted.

## Next passes (pick from here)

1. Match to the reference recording once it arrives: hero motion, section rhythm, cursor and hover details.
2. Landing demos from the spec: the 3D "newest addition" viewer (T16, T18) and the client-side spec check (T14), both as product windows like the hero.
3. Workspace screens in ticket order with the same card language: Plan (timeline, board, workload, risks), then Car, Money, Portfolio, Chat, Team, Settings. Each one gets its example state until its ticket lands.
4. A `/preview` gallery of every screen so design reviews do not need a signed-in account.
5. Login and onboarding polished to the new language (they inherit the tokens already).
6. Lighthouse pass on mobile (target 85 or better) with the canvas and motion lazy where it helps.
7. Privacy and terms pages in the same type and rhythm.

## Not decided yet

- The reference recording's specifics.
- Whether the flow field stays or gives way to real product video.
- Product name (O1). The mark survives a rename; the wordmark files need one regeneration.
