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
