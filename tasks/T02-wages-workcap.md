# T02 — Minimum wages + off-campus work cap

## Goal
Add `min_wage_hourly` rows for ON, QC, BC, AB, MB, NS, SK and one `work_cap_hours_week` row for CA.

## Do
- Source minimum wages from **each province's own government page** (not news, not aggregators).
  The federal ESDC minimum-wage database may be used to *find* the provincial page, not as the source.
- One row per rate in force on today's date. If a future increase is officially announced, add it as a
  second row with its own `effective_date`.
- Work cap: the IRCC page on canada.ca about working off campus as an international student. Record the
  weekly hour limit during academic sessions. Put the scheduled-break rule in `notes`.
- Fill `source_locator` with the sentence or table row where the number appears.
- ids: `min-wage-hourly-{prov lowercase}-{YYYY-MM of effective_date}`, `work-cap-hours-week-ca-{YYYY-MM}`.

## Acceptance
- `npm test` green. 8+ new rows.
- Builder report lists every row's URL so the owner can verify each one by hand.

## Hard rule
If you can't load a page, leave that province out and say so. Never use a remembered number.

## Questions for architect

## Builder report
