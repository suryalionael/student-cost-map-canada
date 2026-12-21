# T08 — Methodology page (`/methodology`)

## Goal
Render `docs/methodology.md`, then a generated table of every row in `figures.csv`
(metric, place, value + unit, source link, retrieved, effective, estimate badge, notes).

## Must
- Grouped by metric; place shows city name or province code.
- A "Last data refresh" line = max `retrieved_date`.
- Link to the refresh checklist on GitHub (placeholder URL constant until the repo is public).

## Acceptance
build + tests green; every figure row appears exactly once.

## Questions for architect

## Builder report

### What changed
- `docs/methodology.md`: removed the builder note; filled the survey-month TODO (October 2026, period `2026-10`) and the student-rate TODO (ON under-18 $16.90, AB under-18 $13.00 job creation student wage, both as recorded in the wage rows' notes).
- `src/lib/site.ts`: `REFRESH_CHECKLIST_URL` constant (GitHub link to `docs/refresh-checklist.md` on `main`).
- `src/lib/methodology.ts`: `METRIC_ORDER`, `METRIC_TITLES`, `groupFigures` (grouped by metric in §4.4 order, cities alphabetical, extra effective dates newest first), `placeLabel` (city name, province code, or "Canada"), `lastRetrievedDate`, `renderFigureGroups` (table per metric: Place, Value, Source link + locator, Retrieved, Effective, Estimate badge with notes tooltip, Notes; every value/URL escaped).
- `src/lib/calc-view.ts`: exported `formatFigureValue` (was module-private) so the methodology table formats values identically to the calculator (e.g. `$191.40 per 4-month term`, `24 hours/week`).
- `src/pages/methodology.astro`: renders `docs/methodology.md` as Astro Markdown, then "Last data refresh: {max retrieved_date}. {n} figures in the table below.", the checklist link, and the generated table.
- `src/styles/global.css`: `.prose` measure, `.last-refresh`, `.figure-group`, `.figures-table` (wraps long URLs/notes via `overflow-wrap: anywhere`, `min-width: 57rem` so narrow screens scroll inside `.table-scroll`), `.badge`.
- Added `tests/methodology.test.ts` (6 tests).

### Behaviour and decisions
- The table is generated at build time from the validated CSV; 6 groups with 15/15/15/15/7/1 rows = 68 rows, one `<tr id="figure-{id}">` per figure, no duplicates.
- "Last data refresh" is the max `retrieved_date` across all figures (currently 2026-12-21); if the CSV is empty it renders an empty `<time>` (not expected in practice).
- Rows show stored estimates with an "estimate" badge whose tooltip is `notes`; the app's computed estimates (share of 2-bedroom) are not rows, and the intro paragraph says so.
- No client JavaScript on this page. Table is plain HTML inside `.table-scroll` for narrow viewports.

### How verified
- `npm test`: 6 files, 280 passed (including 6 new methodology tests on real data).
- `npm run typecheck`: 0 errors (1 pre-existing hint in architect-owned `src/lib/schema.ts:60`).
- `npm run build`: 3 pages.
- In Chrome against `npm run preview` at 1280px: `/methodology/` shows the Markdown sections, "Last data refresh: 2026-12-21", 68 rows, and the table fits the 920px content column (no horizontal scroll at desktop; `.table-scroll` handles narrow screens).
- Lighthouse 12 (headless Chrome, accessibility only) on `/methodology/`: **accessibility 100**.

### Notes for owner / architect
- `REFRESH_CHECKLIST_URL` points at the GitHub `main` copy of the checklist; it will 404 while the repo is private (as the task anticipated).
- No new dependencies.
