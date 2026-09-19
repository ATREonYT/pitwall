# Pit Wall — visual refinement

This project is based on the September 19 pitwall-source.zip. The earlier mock-up and original downloads have not been overwritten.

## What changed

- A shorter landing page with Manrope typography, a blue metallic ribbon, a pause control, an interactive product preview, and the existing early-access form.
- Consistent rounded controls and navigation, quieter surfaces, more readable page headings, and separate rows for workspace tabs.
- Today uses one compact attention strip instead of four separate metric cards. Working lists use subtle dividers instead of enclosing every section in a box.
- Mobile task titles wrap. Settings fields stack so labels stay readable. The car-version table has more space before the detail column appears.
- Existing task drawers, planning, car versions, budget, portfolio, chat, team and settings remain in place.
- Team appearance changes are cleaned up when leaving the workspace, so they no longer change landing-page colours.

## Reviewing locally

Use Node 22 or later and pnpm 10.33.0. Install with `pnpm install --frozen-lockfile`, configure the variables described in `.env.example`, then run `pnpm dev`.

- `/` — landing page
- `/preview` — sample workspace, no sign-in required
- `/app/today` — existing protected account route

For a UI-only preview, the Supabase URL/key and database URL may use local placeholder values. Authentication, account actions and the early-access form need genuine service configuration to work. The preview uses only the pre-existing sample season store; its changes reset on reload. Personal appearance preferences retain the existing browser storage behaviour. It is not a shared team backend.

## Main extension points

- `src/components/marketing/refined-landing.tsx`: landing page and sample showcase.
- `src/app/refinement.css`: shared visual refinement, responsive rules, and reduced-motion support.
- `src/components/workspace/page-header.tsx` and `row.tsx`: common workspace layout.
- `src/lib/workspace-navigation.tsx`: keeps links inside the sample workspace while preserving protected app links.
- `src/app/preview`: sample routes reuse the existing screens.

## Validation

- Production build passed.
- TypeScript and ESLint passed. ESLint's plugin resolution was adjusted for pnpm's dependency layout.
- Existing suite: 64 tests passed, 12 skipped by the existing setup.
- Browser checks: desktop landing/Today/Car/Chat; all eight workspace sections at 390px; task completion; planning tabs; version detail navigation; mobile landing and menu; product preview switching and animation pause.
- No page-level horizontal overflow found in the checked mobile screens. Wide planning charts/boards retain their intentional internal scrolling.
- Live authentication, database writes, and actual email delivery were not tested.
