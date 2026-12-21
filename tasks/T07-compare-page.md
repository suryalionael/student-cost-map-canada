# T07 — Compare page (`/compare`)

## Goal
SPEC §3.2: scenario inputs (no city), ranked table of all cities by gap, Leaflet map.

## Must
- Ranking uses `compute()` per city. Cities with `ok: false` go in a "Not enough data yet" list.
- Table sortable by column; default sort gap descending. It's the accessible equivalent of the map.
- Map: Leaflet + OSM tiles with attribution; circle markers, diverging colour centred at 0 (shortfall vs surplus),
  colour-blind-safe; popup shows city, gap, link to `/?city=<id>`. Map is `aria-hidden` with a note pointing to the table.
- `/?city=<id>` preselects the city on the calculator (add that to T06's page if missing).

## Acceptance
build + tests green; map loads without errors in the console; a11y ≥ 95.

## Questions for architect

## Builder report

### What changed
- `src/lib/compare.ts` (browser-safe, unit-tested): `compareCities` (runs `compute()` per city, rows sorted by gap desc with name tie-break, returns `missing`, the scenario `warnings`, and `maxAbsGap`), `sortCompareRows`, `defaultDirection`, `divergingColor`.
- `src/lib/compare-view.ts`: `renderCompareTable` (sortable header buttons, `aria-sort`, city links to `/?city=<id>`), `renderMissingCities` ("Not enough data yet" list), `cityPopupHtml`, `COMPARE_COLUMNS`.
- `src/lib/calc-view.ts`: exported `METRIC_LABELS`, `renderWarning` and `renderWarnings` so compare reuses the same warning markup; calculator output unchanged.
- Replaced placeholder `src/pages/compare.astro` with scenario inputs (no city), warnings region (`role="status"`), Leaflet map, attribution/legend, table and missing list. Build-time HTML renders the table + missing list + warnings for the default scenario (international, in session, 20 h, bachelor, $0).
- `src/pages/index.astro`: reads `?city=<id>` on load and preselects that city when it is one of the 15 ids, then recomputes; unknown ids are ignored.
- `src/styles/global.css`: map, legend, swatch, attribution and table/sort-button styles.
- Dependencies added: `leaflet` (the map library SPEC §5 names), `@types/leaflet` (dev, TypeScript types).
- Added `tests/compare.test.ts`; updated nothing in `tests/calc.test.ts` / `tests/calc-view.test.ts`.

### Behaviour and decisions
- Table columns: City, Rent (per month), Transit (per month), Minimum wage (per hour), Gross income (per month), Monthly gap (income minus costs), Break even (hours per week). Default sort: monthly gap descending (largest surplus / smallest shortfall first). Clicking a new column uses its first direction (name and break-even ascending, the rest descending); clicking the active column flips it. After a sort the same header button is refocused so keyboard focus is not lost. `aria-sort` is on the active `<th>`; the arrow is `aria-hidden`.
- Table caption + hint state that income is gross; the calculator carries the "Before tax, CPP and EI." note.
- Missing cities: any city whose `compute()` returns `ok: false` goes to `missing` (with its missing metrics) and is listed under "Not enough data yet" below the table; it gets no row and no map marker.
- Map: Leaflet with OSM standard tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`), `L.circleMarker` per ranked city, fixed radius, fill = `divergingColor(gap, maxAbsGap)` with a dark stroke. Scale is symmetric: 0 → neutral `#e6e6e6`, full shortfall at −maxAbsGap → vermillion `#d55e00`, full surplus at +maxAbsGap → blue `#0072b2` (Okabe-Ito, colour-blind safe); clamped beyond the max; blended towards the endpoint in between.
- Map accessibility: the `#map` div is `aria-hidden="true"`. Leaflet's own focusable controls are not created (`zoomControl: false`, `attributionControl: false`, `keyboard: false`); the attribution is visible HTML just under the map ("Map data © OpenStreetMap contributors." linked), and a visible legend explains the colours. A note above and the table below are the text equivalent; `noscript` says the map needs JavaScript and points to the table.
- Popups: `<strong>City</strong>`, the gap sentence from `calc-view`, and a link to `/?city=<id>`. Link targets use `encodeURIComponent(cityId)`.
- Initial client render calls `update()` on load so the map has markers before any input changes (the build-time table is replaced with the same rows); scenario changes clear and re-add markers and re-fit bounds. `scrollWheelZoom` is off so the page scroll is not hijacked over the map.
- Warnings behave as on the calculator: the estimate warning shows when housing is `share_of_two_bedroom`; the work-cap warning shows only for international + in_session + hours over the cap (with clickable source link). The estimate badge/tooltip itself is calculator-only since the compare table has no rent-cell badge.
- Hours default/editing rules and input clamping match T06 (`20`, `37.5` on coop until the hours field is edited, hours clamped 0–60 rounded to 0.5 on blur, other costs ≥ 0).

### How verified
- `npm test`: 5 files, 273 passed (12 new compare tests on real CSVs + model functions).
- `npm run typecheck`: 0 errors, 1 pre-existing hint in architect-owned `src/lib/schema.ts:60`.
- `npm run build`: 3 pages; `/compare/index.html` contains the server-rendered table.
- In Chrome against `npm run preview`: 15 markers on load with no focusable elements inside `#map`; all 15 OSM tiles loaded (12/12 at Canada zoom) with no console errors; name/rent sorting and `aria-sort` update and focus returns to the clicked header button; housing change to share halves rents and shows the estimate warning; coop sets hours to 37.5; 40 h international in session shows the cap warning; marker click popup shows city, gap sentence and `/?city=london` link; `/?city=vancouver` preselects Vancouver on `/` (gap "You'd be $135 short each month", BC wage / Vancouver rent / Vancouver transit sources). Unknown `?city=` ignored (code path).
- Lighthouse 12 (headless Chrome, accessibility only) on `/compare/` of the preview build: **accessibility 100**.

### Notes for owner / architect
- Tiles are fetched from `tile.openstreetmap.org` in the browser at view time (the map is the one intentional runtime network call; it is the SPEC §3.2 Leaflet + OSM requirement; no data figures come from it). If the site is ever offline-only, tiles would need to be bundled.
- The map is pointer-only on purpose (it is `aria-hidden`); keyboard and screen-reader users get the sortable table, which carries the same numbers and city links.
- Compare page needs `leaflet` CSS in the bundle (~15 KB raw). Calculator JS chunk is shared with compare (Leaflet is only on `/compare`).
