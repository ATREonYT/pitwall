# Pit Wall — Design System

> **Update, 16 Sep 2026 (Alex's decision):** the product is built on templates, not on the bespoke rules below. The app uses shadcn/ui components and blocks; the public site uses the open-source Launch UI sections. The tokens in §1, the fonts in §2 and the copy rules in §6 still apply and are mapped onto the templates' theme variables in `src/app/globals.css`. Where §3 to §5 and §7 conflict with the templates' own conventions (radius, shadows, glows, gradients, animated reveals), the template wins. See `docs/DECISIONS.md`.

The look is **pit-wall telemetry**, not SaaS. Data-dense, precise, dark, one accent used for state. Reference: `docs/reference/landing-prototype.html` (marketing) and formula1.com live timing (density). If a choice is not covered here, pick the quieter option.

## 1. Tokens (CSS variables → Tailwind theme)

### Product UI (dark only)
```
--bg          #0B0D10   page ground
--bg-2        #12161B   raised areas, rail, sticky bars
--panel       #181D23   cards, panels, composer
--line        #262D35   all hairlines
--ink         #F2F4F6   primary text
--muted       #8F99A3   secondary text, labels
--accent      #F2C230   marshal yellow: CTAs, "new", selection, progress
--accent-ink  #141207   text on accent
--ok          #3DD68C   pass, done, online
--warn        #F2C230   (same as accent; warnings use the amber tint below on light surfaces)
--danger      #E0342A   penalties, overdue, start lights
--danger-dim  #3A1512   danger tint
--ok-dim      #12301F   ok tint
--warn-dim    #3A2C0A   warn tint
```
### Marketing light sections
```
--paper       #E8EAE6   --paper-2 #DDE0DB   --paper-ink #14181D   --paper-muted #565E66   --paper-line #C9CDC6
--accent-on-paper #8A6A00
```
Never use Tailwind's default palette names (`slate-500`, `blue-600`…) in components; only tokens.

## 2. Typography
- Display/headings: **Barlow Condensed** 700–800, uppercase, `letter-spacing: .005em`, line-height .95–1.05, `text-wrap: balance`.
- Body/UI: **Barlow** 400/500/600, 16px base, line-height 1.5.
- Numbers, codes, timestamps, labels: **JetBrains Mono**, `font-variant-numeric: tabular-nums`. Every number in the product is mono. Labels are 11–12px uppercase with `.1em` tracking.
- Scale: 12 · 14 · 16 · 18 · 22 · 28 · 36 · 48 · 64 (rem equivalents). No other sizes.
- Body line length ≤ 65ch.

## 3. Layout and surfaces
- Grid: 4px base; 12 columns on desktop, 4 on phone; 16px side gutter minimum; 20px on desktop.
- Radius: 3–4px max. Buttons 3px, panels 4px, avatars circle. No `rounded-xl+`.
- Borders: 1px `--line` hairlines do the separation. **No box shadows. No gradients** except the two radial atmosphere glows in the marketing hero. **No blur** except the sticky nav backdrop.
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

## 5. Motion
- Product: 150–250 ms ease-out transforms/opacity for state changes; list reorders via layout animation; nothing loops. Task tick: checkbox fills accent, row fades out over 200 ms.
- Marketing: one orchestrated moment (start lights via GSAP timeline: 5 × 900 ms on, random 400–1300 ms hold, all off), scroll progress bar, numbers count up once on scroll, transform-only reveals from a visible state. Nothing floats, glows continuously, or parallaxes.
- `prefers-reduced-motion`: all of the above become instant; lights show the final "lights out" state.

## 6. Copy
Write like a teammate: "Book the CNC before your buffer runs out", not "Streamline your workflow". Buttons say what happens ("Build my season", "Save scrutineering record"). Errors say what went wrong and what to do. No exclamation marks. Racing vocabulary is welcome when accurate (scrutineering, parc fermé, sector), never as decoration.

## 7. Do-not list (what makes it look generated)
Purple/blue gradients · Inter/Space Grotesk · identical rounded cards with icons · emoji as section markers · centred everything · glowing orbs/blobs · stock illustrations · "Streamline/Supercharge/Unlock" copy · drop shadows on everything · animated backgrounds without purpose.
