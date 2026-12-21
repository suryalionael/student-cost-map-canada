# T06 — Calculator page (`/`)

## Goal
SPEC §3.1 UI, using `compute()` from T05. Data loaded at build time and serialized into the page;
recomputation happens client-side on input change (a small island or plain `<script>`, no framework needed).

## Must
- Labelled inputs per SPEC table; hours default switches to 37.5 when term = coop (unless user edited it).
- Result: big gap sentence ("You'd be $412 short each month"), breakdown table, break-even hours.
- Each number has a footnote link → source list under the result (source name, link, retrieved, effective).
- Warnings inline with `role="status"`. "Gross, before tax, CPP and EI" next to income.
- Missing data → "We don't have {metric} for {city} yet" instead of a result.
- Works without JS: shows the default scenario rendered at build time.

## Acceptance
build + tests green; keyboard-only usable; Lighthouse a11y ≥ 95 (report the score).

## Questions for architect

## Builder report

### What changed
- Split `src/lib/calc.ts` into `src/lib/calc-core.ts` (pure `compute`, `pickFigure` and types; no Node imports, safe for the browser bundle) and `src/lib/calc.ts` (`export * from "./calc-core"` plus `loadValidated()` with the Node-only CSV reads). Existing imports from `src/lib/calc` keep working; `tests/calc.test.ts` untouched.
- Added `src/lib/calc-view.ts`: pure HTML-string renderers shared by the build-time render and the client script — `renderCalculator`, `formatMoney`, `gapSentence`, `escapeHtml`.
- Replaced the placeholder `src/pages/index.astro` with the calculator: labelled native inputs (city, student type, term type, hours 0–60 step 0.5, housing, other monthly costs), result region with gap sentence, breakdown table, break-even hours and linked source list, plus a serialized data `<script type="application/json">` and a bundled client `<script>` that recomputes on input.
- `src/lib/data.ts`: `DATA_DIR` now resolves from `process.cwd()` instead of `import.meta.url`, because Astro bundles it into `dist/.prerender` where the relative path no longer points at `data/`.
- Added styles in `src/styles/global.css`; added `tests/calc-view.test.ts`.
- No new dependency.

### Behaviour
- Build-time HTML is the default scenario (Toronto, international, in session, 20 h/week, bachelor, $0 other) so the page is complete with JS disabled. Client script reads `{cities, figures}` from the page and re-renders the same two containers on every `input`/`change`; `asOf` is `new Date()` at render time.
- Hours default: 20, or 37.5 when term = coop; switching term keeps updating the default until the user edits the hours field, after which it is left alone. On blur hours are clamped to 0–60 and rounded to the nearest 0.5; other costs are clamped to ≥ 0; empty/invalid hours revert to the term's default.
- Gap sentence uses whole dollars ("You'd be $44 short each month." / "You'd have $1,317 left each month.") and "You'd break even each month." when the rounded gap is $0. Table shows all amounts to the cent; break-even hours to 1 decimal. Money is never rounded in the library, only in `calc-view.ts`.
- Every sourced number has a superscript marker (`aria-label="Source N"`) linking to `#src-<figureId>` in the Sources list (source name, value/unit, retrieved date, effective date, URL, locator, notes). Computed rows (total costs, monthly gap, break-even) carry the markers of the figures they are computed from; user-entered "other costs" has no marker and is labelled "You entered this". Gross income is labelled "Before tax, CPP and EI." and the footer repeats it.
- Term/annual passes show the original price in the row note (e.g. "$191.40 per 4-month term") next to the monthly equivalent. Transit rows whose notes say the pass is included in fees get the label "Included in student fees at {reference_school}" (regex over `notes`: `included in|charged to tuition|funded by`; Toronto and Montréal do not match and are not labelled).
- Warnings render in a stable container `#calc-warnings` with `role="status" aria-live="polite"` above the result, so changes are announced. Work-cap warning text comes from `compute()` with its URL turned into a link; the cap row is added to the Sources list only when that warning shows. The estimate badge sits inline on the rent row with a `title` tooltip carrying `compute()`'s explanation, and the same explanation appears in the warnings region.
- Missing data returns the missing-metric sentences ("We don't have {metric} for {city} yet.") instead of the result, one per missing metric.

### How verified
- `npm test`: 4 files, 261 passed (249 existing + 12 new in `tests/calc-view.test.ts`, which uses the real CSVs).
- `npm run typecheck`: 0 errors, 1 pre-existing hint in architect-owned `src/lib/schema.ts:60`.
- `npm run build`: 3 pages built; `dist/index.html` contains the default-scenario result server-rendered.
- Interactive check against `npm run preview` in Chrome: coop switches hours to 37.5 and clears the cap warning; switching back restores 20 while hours are untouched; 40 h international in session shows the 24 h/week cap warning with clickable link and adds the cap source; after editing hours the term switch leaves them alone; share of 2-bedroom shows the badge/title and estimate warning; Vancouver/London show the converted transit amounts and fee labels; no console errors.
- Lighthouse 12 (headless Chrome, `--only-categories=accessibility`) on the preview build of `/`: **accessibility 100**.
- Keyboard: all inputs are native labelled controls in DOM order with visible focus outlines (global CSS); footnote links and source links are ordinary anchors.

### Notes for owner / architect
- Client bundle is ~27 KB gzipped because `calc-core.ts` imports `WEEKS_PER_MONTH` from `schema.ts`, which pulls Zod into the browser bundle. Works fine; if bundle size matters later, the constant could live in a zod-free module (architect-owned schema change, not made here).
- The "included in student fees" label is derived from `notes` by keyword; if a future row's wording changes, the label silently disappears (the full notes always display in the Sources list).
- `src/lib/data.ts` (builder-created in T01) now resolves `data/` from `process.cwd()`; this assumes `npm run build`/`test` run from the repo root, which npm scripts and CI do.
