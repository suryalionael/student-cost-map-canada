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
Added 8 rows (all retrieved 2026-12-21) to `data/figures.csv`:

| id | value | effective | source_url |
|---|---|---|---|
| min-wage-hourly-on-2026-10 | 17.95 | 2026-10-01 | https://www.ontario.ca/document/your-guide-employment-standards-act-0/minimum-wage |
| min-wage-hourly-qc-2026-05 | 16.60 | 2026-05-01 | https://www.cnesst.gouv.qc.ca/en/working-conditions/wage-and-pay/wages/minimum-wage |
| min-wage-hourly-bc-2026-06 | 18.25 | 2026-06-01 | https://www2.gov.bc.ca/gov/content/employment-business/employment-standards-advice/employment-standards/wages/minimum-wage |
| min-wage-hourly-ab-2018-10 | 15.00 | 2018-10-01 | https://www.alberta.ca/minimum-wage |
| min-wage-hourly-mb-2026-10 | 16.40 | 2026-10-01 | https://www.gov.mb.ca/labour/standards/doc,minimum-wage,factsheet.html |
| min-wage-hourly-ns-2026-10 | 17.00 | 2026-10-01 | https://novascotia.ca/lae/employmentrights/minimumwage.asp |
| min-wage-hourly-sk-2026-10 | 15.70 | 2026-10-01 | https://www.saskatchewan.ca/business/employment-standards/payment-of-wages-payroll-administration-benefits-and-time-sheets/minimum-wage-and-reporting-for-duty-pay |
| work-cap-hours-week-ca-2026-12 | 24 | 2026-12-14 | https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/work-off-campus.html |

Notes for owner verification:
- **QC effective_date:** the CNESST page shows the $16.60 rate but not its start date. The start date
  2026-05-01 comes from the Regulation respecting labour standards (N-1.1, r. 3) s. 3 as amended by
  O.C. 576-2026 ("This Regulation comes into force on 1 May 2026"), via Légis Québec / Gazette officielle.
- **AB effective_date:** alberta.ca/minimum-wage shows $15/hour with no date. 2018-10-01 comes from
  Alberta's own "Minimum wage expert panel" page (https://www.alberta.ca/minimum-wage-expert-panel) and
  the Employment Standards Regulation schedule. No later general increase was found.
- **Work cap effective_date:** the IRCC page is "date modified 2026-12-14"; I used that as effective_date.
  The page says 24 h/week during regular school terms/semesters, unlimited hours during scheduled breaks.
- No officially announced future increases were found for any of the 7 provinces as of 2026-12-21,
  so only one row per province is present. (ON and SK are effective Oct 1, 2026; NS moved to $17 on the
  same date after its April 1, 2026 step; MB Oct 1, 2026.)
- Missing: none of the 7 provinces in scope were skipped.
- `npm test`: 43 passed, 16 skipped (coverage still skipped).
