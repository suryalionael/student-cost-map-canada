# T03 — CMHC average rents

## Goal
`rent_bachelor`, `rent_one_bedroom`, `rent_two_bedroom` for all 15 cities (45 rows), latest Rental Market Survey.

## Do
- Source: CMHC Housing Market Information Portal, https://www03.cmhc-schl.gc.ca/hmip-pimh/ ,
  Primary Rental Market → Average Rent by Bedroom Type, for the CMA named in `cities.csv:cma_name`.
  If the portal is hard to script, CMHC's downloadable Rental Market Report data tables (Excel) for the same
  survey year are an acceptable source. Record which one you used in `source_name`.
- `period` = survey month (October of the survey year, e.g. `2025-10`). `effective_date` = first day of that month.
- Total (not by zone) figure for the CMA. If CMHC marks a value as suppressed (`**`) or low reliability,
  leave it out or set `is_estimate=true` and explain the reliability code in `notes`.
- Optionally write `scripts/extract-cmhc.ts` if you parse a downloaded file; keep the downloaded file **out**
  of git and note its URL in the report.

## Acceptance
- `npm test` green; 45 rows or a listed reason for each missing one.
- Report includes a table city × bedroom type with values, so the owner can eyeball outliers.

## Questions for architect

## Builder report
