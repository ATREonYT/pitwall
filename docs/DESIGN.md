# SubOne — Design System

> **Update, 23 Sep 2026 (Alex's decision):** the product is **SubOne**. The mark is "less than one": a chevron and a numeral on the 32-unit grid (`src/lib/brand.ts`), the name as a sign, a car under one second. The wordmark sets the name in tracked capitals with its weight split, SUB extrabold and ONE regular, so it reads as two words without a gap. The app icon is the mark in white on graphite. `pnpm brand` regenerates every file in `public/brand` and the favicon from the mark's path and Geist.

> **Update, 21 Sep 2026 (Alex's decision):** the product moves from navy to **white**. A white canvas, near-black ink, warm-neutral greys, hairline borders, stacked soft shadows, and one ink for every primary action; the team's colour paints the marks only (badge, today, current week, progress), never the buttons. Type is **Geist** with **Geist Mono** for numbers. Controls are 8 px, cards 10 to 14 px, windows 16 to 18 px; pills only for the public site's calls to action. Motion follows the standards in `.claude/skills/animate` and `review-animations`: ask whether it should animate at all, `ease-out` on entrances, transform and opacity only, under 300 ms in the product, press feedback on every button, reduced motion shipped with the animation. The token table in §1 is the current one; the palette below it is history.

> **Update, 16 Sep 2026 (Alex's decision):** the product is built on templates, not on the bespoke rules below. The app uses shadcn/ui components and blocks; the public site uses the open-source Launch UI sections. The tokens in §1, the fonts in §2 and the copy rules in §6 still apply and are mapped onto the templates' theme variables in `src/app/globals.css`. Where §3 to §5 and §7 conflict with the templates' own conventions (radius, shadows, glows, gradients, animated reveals), the template wins. See `docs/DECISIONS.md`.

The look is **pit-wall telemetry**, not SaaS. Data-dense, precise, dark, one accent used for state. Reference: `docs/reference/landing-prototype.html` (marketing) and formula1.com live timing (density). If a choice is not covered here, pick the quieter option.

## 1. Tokens (CSS variables → Tailwind theme)

> **Update, 18 Sep 2026 (Alex's decision):** the palette moved from yellow on cool black to a softer blue on deep navy. Fewer words, more product on screen, and motion everywhere it helps. See `docs/DIRECTION.md`.

> **Update, 18 Sep 2026, evening (Alex's decision):** "simpler and more techy". Every chart is hand-drawn SVG following the mark rules in `docs/DIRECTION.md`.

> **Update, 19 Sep 2026 (Alex's reference):** the surface pass. Inter replaces Barlow and Barlow Condensed, the base radius grows to 12 px, divider lines come out of the interface in favour of panels and whitespace, glows and bloom come out of the graphics, and the hero visual is a chrome sweep rather than a lit ribbon. The workspace sits in an inset rounded panel beside the sidebar.

### The team's own colour

Eight accents (`src/lib/team/accents.ts`) each carry a `fill`, an `ink` for text on that fill, a `text` lifted to read on the dark ground, and a `signal` for the end of the brand gradient. Picking one rewrites `--brand`, `--brand-foreground`, `--primary`, `--primary-foreground`, `--ring`, `--signal` and the ribbon stops, and nothing else. **The status colours and the four categorical chart colours never move**, because a team's colour must never be readable as pass, warning or late, and a series must not change hue when a team changes its badge. A bar that measures the team's own work (workload, budget actual, a meter) follows the accent; a bar that identifies a series does not.

### Product UI (light only)
```
--background   #FFFFFF   page ground (the inset workspace panel) and cards
--sidebar      #F7F7F5   the shell around the workspace, the phone bar
--panel        #FFFFFF   the surface a section sits on, with a hairline
--panel-raised #F7F7F5   a lifted or sticky surface, the preview notice
--accent       #F0F0ED   hover fills, tinted pills
--muted        #F3F3F1   quiet fills
--border       #E4E4E0   card and control borders
--input        #D6D6D1   input borders
--hairline     #ECECE9   row dividers, chart and calendar grids
--foreground   #161616   primary text
--muted-fg     #52524C   secondary text, labels (7.9:1 on white; never faded further for text)
--cobalt       #1C37EE   SubOne's cobalt in the workspace: the thin bar on where you are, and the race number on Today
--primary      #171717   every primary button; hover #2E2E2E; ink on it #FFFFFF
--brand        team accent fill, default graphite #1F1F1F (see src/lib/team/accents.ts)
--brand-fg     the accent as text on white
--ring         the accent; focus rings
--ok           #197A43   pass, done, online          dim #E6F4EA
--warn         #A45F08   warnings                    dim #FFF2DA
--danger       #CF3B31   penalties, overdue, late    dim #FDEAE8
--cat-1..4     #2F6BD6 · #C2417F · #0E7C99 · #6B58D9   chart series identity, in this fixed order (all clear 4.5:1 on white)
shadows        stacked: 0 1px 2px .04 + 0 2px 4px .03 (sm) · 0 2px 4px .04 + 0 8px 16px -4px .06 (md) · 0 8px 16px -4px .06 + 0 24px 32px -8px .10 (xl); cards may add a 1px ring at .06
```

Never use Tailwind's default palette names (`slate-500`, `blue-600`…) in components; only tokens.

## 2. Typography
- Display/headings: **Geist** 600, sentence case, `letter-spacing: -0.038em` at display sizes, line-height ~1, `text-wrap: balance`. The wordmark is the one exception: uppercase, letterspaced; the footer sets it in black italic.
- Body/UI: **Geist** 400/500/600, 13–14px in the product, 16px base on the public site, line-height 1.5.
- Numbers, codes, timestamps, labels: **Geist Mono**, `font-variant-numeric: tabular-nums`. Every number in the product is mono. Labels are 11–12px uppercase with `.1em` tracking.
- Scale: 12 · 14 · 16 · 18 · 22 · 28 · 36 · 48 · 64 (rem equivalents). No other sizes.
- Body line length ≤ 65ch.

### Roles in the product (utilities in `globals.css`, use these rather than ad-hoc sizes)

| Role | Size / weight | Used for |
|---|---|---|
| `page-title` | 1.375rem / 650 | the one `h1` in a page header |
| `metric-xl` | 2.5rem / 680, tabular | the number a screen is about (cash raised, criteria covered, a Today count) |
| `metric` | 1.75rem / 650, tabular | a headline figure inside a panel |
| `metric-sm` | 1.0625rem / 600, tabular | a figure in a card or a chart head, and a person's name |
| `section-title` | 1rem / 600 | the heading above a panel; a column heading on a board |
| `row-title` | 0.9375rem / 520 | the first line of a row or card |
| `row-meta` | 0.8125rem / 400, muted | the second line |
| `col-head` | 0.75rem / 500, muted, sentence case | table column headings and figure labels, set in the text face |
| `label-quiet` | 0.75rem / 500, muted | a step count, a hint, a kicker over a title |
| `label-mono` | mono 0.75rem / 500, uppercase, .08em | identifiers, codes and keys only (FR-12, an invite code, ⌘K); small monospaced type is for what is measured or named by code |

In the workspace, `text-xs` is 13px and `text-sm` 15px (set on the page that holds the shell, so drawers and dialogs follow); the site keeps Tailwind's 12 and 14. Nothing a person reads in the workspace is under 11px.

Hierarchy is carried by **weight and colour before size**: a metric and its label differ by weight, not only by scale, and there are three text greys only (`foreground`, `foreground/70`, `muted-foreground`). A table runs one step smaller than body.

## 3. Layout and surfaces
- Grid: 4px base; 12 columns on desktop, 4 on phone; 16px side gutter minimum; 20px on desktop.
- **Fill the screen, then stop.** Every screen body sits in `.gutter`: full width with a `120rem` cap, centred. Because the cap is in rem it grows with the root type, so a 1920 and a 2560 monitor are both filled and only an ultrawide gets side margins. Width is spent on **more columns, not wider rows**: `SplitScreen` gives a working column plus a `20rem`-plus rail from `xl` (wider again at `2xl`), lists of sections go two-up, and a card grid steps 1 → 2 → 3 as the space arrives.
- **One layout, every monitor.** The root type is fluid: `clamp(16px, 12px + 0.3125vw, 21px)`, so 16px on a laptop, 18px at 1920, 20px at 2560, capped at 21px. Everything else is written in rem and grows with it, including the hand-drawn charts, which multiply their geometry by `useRootScale()`. Phones and tablets stay at the 16px baseline. Never size type or spacing in px.
- **Density is a setting.** `--row-min`, `--row-min-tall` and `--screen-gap` carry the vertical rhythm; `:root[data-density="compact"]` takes a step out of all three plus row and panel padding. Never hardcode a row height.
- Radius: 10px base (`--radius`): controls 8px, rows and cards 10px, panels 14px, dialogs and the product frame 16px, avatars and status tags circular. Buttons are 8px in the product and pills only for the public site's calls to action.
- **Panels and whitespace do the separating, not lines.** A section is a `--panel` surface with one soft border; rows inside it carry no rule and lift on hover. Hairlines survive only as chart and calendar grids, where they are data chrome. No box shadows beyond the stacking panels. No glow, no bloom, no backdrop blur except the phone bar.
- Cards only for things that are objects (a task, a version, a sponsor). Lists of data are tables/rows with hairlines, not cards.
- Left rail on ≥1024px (64px collapsed / 220px expanded); bottom bar (5 items, 56px + safe-area) on phones.

## 4. Components (name → rules)
- **Button**: `primary` accent fill + accent-ink text; `ghost` transparent + `--line` border; height 40 (36 compact); condensed uppercase label 15px, tracking .06em. Focus ring 2px accent, offset 2px.
- **Status chip**: mono 11px uppercase, tinted background + coloured text: ok / warn / danger / neutral. Chips carry text, never colour alone.
- **Timing row**: 52px position column (mono muted), name + sub-line, mono time, status chip right-aligned. Used for milestones, versions, sponsors.
- **Panel header**: 11px mono uppercase label on `--bg-2`, hairline below.
- **Countdown**: mono, 28–36px, `T−19 DAYS`, turns danger ≤ 7 days.
- **Gantt**: bars 20px tall, `--panel` fill, progress fill accent at 35% opacity, critical path bar outline accent, buffer hatched with 1px diagonal lines at 20% ink, today line 1px danger.
- **Sparkline**: 1.5px ink line, last point accent dot, no axes, faint baseline.
- **3D viewer chrome**: toolbar of ghost icon buttons top-right; measurement readout bottom-left in mono; "what's new" legend chips: added = accent, changed = amber tint, removed = ghosted.
- **Chat message**: avatar 28px, name 14px 600, time mono 11px muted, body 15px; mentions accent text; thread pill mono; AI messages have a left 3px accent rule and the label `AI draft — review before use`.
- **Empty state**: one sentence in muted + one primary action. No illustrations.
- **Toast**: bottom-centre on phones, bottom-right on desktop, 4s, hairline, no icon.
- **Next move** (Today): one task on a raised card, 14px radius, the small stacked shadow; title 19px 600; the team's own note under a 2px hairline rule; "Why it matters" and "Done looks like" from the playbook in two columns; Done (ink), Start (outline), Open (ghost), Not now (ghost, pushed right). At most two rows after it and a count of the rest, never the rest itself. Finishing it swaps the card: 240 ms `ease-out` in from 10px below, 140 ms out.
- **Playbook row**: a status mark (ink disc with a tick for done, a dot for planned, a dashed ring for not planned, a minus for left out, warn ink when late), the title, a tier pill only for steps beyond the must-dos, then owner and date with Open, or the date it should land by with Plan it and a menu holding Already done and Leave out. A row opens to show why and what done looks like; a phase with nothing left starts folded.
- **Points bars and fit columns**: built to the dataviz skill. Points bars: length is the points an area carries; the fill is done in the accent, planned in the accent mixed 55% into the panel, the rest a track in 9% ink, parts 2px apart. The done and planned pair was run through the skill's validator as an ordinal ramp for all nine accents and passes. Fit columns: work already planned below in the 55% tint, the new steps above in the accent, 2px apart, the team's hours as a 1px ink line with its label. Both carry a hover tooltip and a table for screen readers.
- **Tour**: a 336px card, 14px radius, the extra-large shadow, placed under or over what it explains, or in the corner when that fills the screen; a 2px ring around the thing with a 6% dim beyond it that leaves the page usable; docked above the bottom bar on phones. Escape ends it. Its step travels in the address as `?tour=N`.
- **Drawings**: line drawings made from the car's own model, silhouette at 1.8px and sharp edges at 1.1px, on 28px graph paper; dimensions in the drafting style, with end ticks and the value in mono sitting on the line.

## 5. Motion
- First ask whether it should animate at all: nothing on a keyboard shortcut or a thing seen a hundred times a day; hover and list navigation near-imperceptible; modals, drawers and toasts standard; delight only on rare, first-time moments.
- Product: transform and opacity only, `ease-out` on entrances (`--ease-out: cubic-bezier(.23,1,.32,1)`), `ease-in-out` for movement on screen, drawers on `--ease-drawer`; 100 to 160 ms for press feedback, 150 to 250 ms for menus, 200 to 300 ms for dialogs and drawers, nothing over 300 ms. Every button scales to 0.98 on press. Nothing loops.
- Workspace: quick, 150 to 220 ms. A view fades in over 150 ms, a drawer slides in over 220 ms and out over 180; a finished task clears, the next one moves up, and the progress it changes eases to its new value (500 ms, the one slower movement, because it is the result). Slower, cinematic motion is the public site's alone.
- Public site: the headline rises line by line on load (about 1 s `ease-out`, 90 ms between lines) while the sample car rolls onto the stage along its own line and brakes to a stop (1.5 s `ease-out`), light trails drawing in behind it; then the page moves only with the reader. When the live car takes over from the poster, its track lights up (a grid on the floor in the pool of light, and the line the car runs on, threaded through its guides) and the trails, their job done, fade. The front stage is held while a scroll drives the car: it turns from its front three-quarter to its back as the track rolls back under it, and the headline's lines part as they lift away; the car eases after the scroll rather than jumping with it, and draws nothing while it is still. The scroll cue shows only when there is a car that can turn. The cobalt statement slides up over the stage, which sinks back 5 % as it is covered, its sentence fills in word by word at reading pace, and its three figures count up once. Sections below arrive once as they come into view (headings line by line, the rest fading up 24 px, 70 ms apart), and never again. Cards fill with cobalt on hover, only on screens with a pointer that hovers. The name at the foot of the page rises into place as the footer arrives. Light trails draw once and stop. The product frame walks through its screens every 6 s until touched, and can be paused.
- `prefers-reduced-motion`: fewer and gentler, never zero; position changes go, opacity stays. On the front page the car stays a still picture (no three.js at all) and does not roll in, nothing moves with the scroll, there is no scroll cue, the statement is simply full, its figures are simply there, and sections fade in.

## 6. Copy
Write like a teammate: "Book the CNC before your buffer runs out", not "Streamline your workflow". Buttons say what happens ("Build my season", "Save scrutineering record"). Errors say what went wrong and what to do. No exclamation marks. Racing vocabulary is welcome when accurate (scrutineering, parc fermé, sector), never as decoration.

### The front page's colour (public site only: `--site-*` in `globals.css`, used by `src/app/stage.css`)
White stays the page. Colour arrives in three places and nowhere else: a near-black stage (`#0b0c10`) where the car is photographed, lit only by the pool of cobalt light it stands in and a faint drafting grid; one solid cobalt panel (`#1c37ee`, the car's livery) for the statement, the primary buttons on dark, the judged-area bars and the card hover fill; and signal orange (`#ff5a1f`) for small details only: eyebrow dots, the stripe on the tyres, icon strokes, one light trail. Dark and cobalt panels are inset from the page edge with large radii, so they read as panels on white rather than as a dark theme.

## 7. Do-not list (what makes it look generated)
Purple/blue gradients · blue-on-navy dark themes · Inter/Space Grotesk · identical rounded cards with icons · emoji as section markers · centred everything · glowing orbs/blobs · stock illustrations · "Streamline/Supercharge/Unlock" copy · drop shadows on everything · animated backgrounds without purpose. On the front page: colour panels are solid, never gradients; the only glow is the light the car stands in; nothing loops.
