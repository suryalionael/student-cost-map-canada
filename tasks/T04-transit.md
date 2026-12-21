# T04 — Student transit passes

## Goal
One `transit_student_pass` row per city, priced for the `reference_school` in `cities.csv`, academic year 2026–27
(or 2025–26 if 2026–27 isn't published yet; say which in `period`).

## Do
- Prefer the school or student union's U-Pass page; else the transit agency's post-secondary pass page.
- Record the price as published (`CAD/month`, `CAD/term` + `term_months`, or `CAD/year`). Don't convert.
- If the pass is mandatory and bundled into student fees, write that in `notes`
  (e.g. "U-Pass fee included in UBC student fees; mandatory for most students").
- If prices differ for domestic vs international students, use the international price and note it.

## Acceptance
- `npm test` green; 15 rows or a listed reason per missing city.

## Questions for architect

## Builder report
