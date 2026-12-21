# T01 — Astro scaffold, Vercel-ready

## Goal
Add an Astro (static output) site to this repo without breaking the existing tests.

## Do
- Add Astro + `@astrojs/check`; `output: "static"`. Pages: `/` , `/compare`, `/methodology` as placeholders
  that each render the page title and "Coming in T06/T07/T08".
- Shared layout: `<html lang="en">`, skip link, header nav with the three pages, footer saying
  "Figures carry their source and retrieval date. Gross income, before tax."
- Scripts: `dev`, `build`, `preview`. Keep `test` and `typecheck` (typecheck may become `astro check && tsc --noEmit`).
- In `.github/workflows/ci.yml` replace the `# T01 adds` comment with `- run: npm run build`.
- No CSS framework. One `src/styles/global.css`, system font stack, respects `prefers-color-scheme`.

## Acceptance
- `npm test`, `npm run typecheck`, `npm run build` all pass; `dist/` has 3 HTML pages.
- No changes to `src/lib/schema.ts`, `tests/`, `data/`.

## Out of scope
Any calculation or data display.

## Questions for architect

## Builder report
- Added `astro.config.mjs` (`output: "static"`), `src/layouts/Layout.astro` (skip link, nav, footer),
  `src/styles/global.css` (system font stack, `prefers-color-scheme`), and placeholder pages
  `src/pages/index.astro`, `compare.astro`, `methodology.astro`.
- `package.json`: added `dev`/`build`/`preview`; `typecheck` is now `astro check && tsc --noEmit`.
  New dev deps: `astro`, `@astrojs/check`. Downgraded `typescript` from 7.1.2 to ^6.0.3 because
  `astro check` refuses to run on TypeScript 7 ("does not currently support TypeScript 7.0").
  All existing tests and tsc still pass on TS 6.
- CI: replaced the `# T01 adds` comment with `- run: npm run build`.
- Verified: `npm test` (19 passed, 16 skipped as before), `npm run typecheck` (0 errors), `npm run build`
  (3 pages: `dist/index.html`, `dist/compare/index.html`, `dist/methodology/index.html`).
- No changes to `src/lib/schema.ts`, `tests/`, `data/`.
- Note: `astro` landed under `dependencies` (npm default); harmless for a static site.
