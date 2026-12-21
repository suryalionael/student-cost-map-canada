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

### What changed
- Appended 45 rows to `data/figures.csv`: `rent_bachelor`, `rent_one_bedroom`, `rent_two_bedroom` for all 15 cities, `period=2026-10`, `effective_date=2026-10-01`, `retrieved_date=2026-12-21`, `is_estimate=false`. No other files touched; no dependency added.
- Source: CMHC Housing Market Information Portal (HMIP), Primary Rental Market → Average Rent ($) → By Bedroom Type → Centres, per-province TableCategory pages (geographyId: ON 35, QC 24, BC 59, AB 48, MB 46, SK 47, NS 12). Each page showed "October 2026" as its reference period on 2026-12-21. `source_url` is the province page the row was copied from; `source_locator` names the CMA row and bedroom column ("CMA total").
- Values are the CMA `Total` column (not by zone, not by construction year). No CMA value was suppressed (`**`); every cell had reliability code `a` (excellent) except the studio (bachelor) cell for Hamilton, Kitchener - Cambridge - Waterloo, Kingston and Edmonton, which are `b` (very good) — recorded in `notes`. No `is_estimate=true` needed since no low-reliability codes (c/d) occur.

### City × bedroom type (October 2026, CAD/month, CMA total)

| City | Bachelor | 1 bedroom | 2 bedroom | Period |
|---|---|---|---|---|
| toronto | 1472 | 1748 | 2044 | 2026-10 |
| montreal | 1029 | 1223 | 1391 | 2026-10 |
| vancouver | 1669 | 1841 | 2421 | 2026-10 |
| ottawa | 1383 | 1624 | 2041 | 2026-10 |
| calgary | 1365 | 1575 | 1906 | 2026-10 |
| edmonton | 1139 | 1299 | 1638 | 2026-10 |
| winnipeg | 933 | 1281 | 1600 | 2026-10 |
| quebec | 888 | 1148 | 1312 | 2026-10 |
| hamilton | 1086 | 1441 | 1682 | 2026-10 |
| waterloo | 1263 | 1585 | 1843 | 2026-10 |
| london | 1040 | 1424 | 1730 | 2026-10 |
| halifax | 1336 | 1548 | 1923 | 2026-10 |
| victoria | 1453 | 1643 | 2165 | 2026-10 |
| saskatoon | 1033 | 1305 | 1593 | 2026-10 |
| kingston | 1199 | 1538 | 1817 | 2026-10 |

### How verified
- Fetched each province HMIP table and copied the October 2026 row for the CMA named in `data/cities.csv:cma_name`; re-fetched ON, QC and BC after the initial pass and parsed AB HTML to confirm the reliability codes.
- `npm test`: 178 passed | 16 skipped (coverage tests still skipped until T05); provenance checks pass for all 45 new rows.

### Missing
- None — all 45 rows present.

### Skipped / notes for owner
- Did not write `scripts/extract-cmhc.ts` (no downloadable file parsed; data read from the HMIP HTML tables).
- Province page rows are aggregates; only the city CMA row was used.
- Spot-check suggestion: Toronto bachelor 1,472 / 1BR 1,748 / 2BR 2,044; Vancouver 1,669 / 1,841 / 2,421; Montréal 1,029 / 1,223 / 1,391.
