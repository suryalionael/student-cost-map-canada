# T12 — Landmark map redesign

The owner picked option D from seven mockups and asked for a smaller map, a less generic look and a short
methodology page. Claude built it directly at the owner's request.

## What changed
- `/` now holds the calculator, a map about half the page wide, the monthly breakdown and the table of all cities.
- `/compare` redirects to `/` and keeps the query, so old shared links still open the same scenario.
- Leaflet and its tile requests are gone. The map is inline SVG.
- The font, Overpass, is served from the site (SIL Open Font License, `public/fonts/OFL.txt`).
- `/methodology` opens with a worked example; the figures sit in collapsed groups.
- Dark mode was dropped.

## Adding a city
Add it to `data/cities.csv`, add a drawing and a place in `src/lib/landmarks.ts`, then rerun
`scripts/build-map-shapes.py`. The build and `tests/landmarks.test.ts` fail if any is missing.
