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
