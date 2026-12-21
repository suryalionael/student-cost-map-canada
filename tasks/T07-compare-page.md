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
