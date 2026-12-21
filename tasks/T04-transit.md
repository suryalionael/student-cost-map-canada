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

### What changed
- Appended 15 `transit_student_pass` rows to `data/figures.csv` (one per city_id, ids `transit-student-pass-{city}-2026-09`), retrieved 2026-12-21, for the 2026–27 academic year. Prices recorded as published, not converted. No other files changed; no dependency added.

### City table

| City | Published price | Unit | term_months | Period | Effective | Source |
|---|---|---|---|---|---|---|
| toronto | 128.15 | CAD/month | — | 2026-09 | 2026-09-01 | TTC — Fares and passes |
| montreal | 66 | CAD/month | — | 2026-09 | 2026-07-01 | STM — Students fares |
| vancouver | 191.40 | CAD/term | 4 | 2026-09/2026-12 | 2026-09-01 | UBC Campus & Community Planning — U-Pass BC |
| ottawa | 240.67 | CAD/term | 4 | 2026-09/2026-12 | 2026-09-01 | uOttawa — U-Pass cost and validity |
| calgary | 175.00 | CAD/term | 4 | 2026-09/2026-12 | 2026-09-01 | UCalgary Calendar P.1.2 |
| edmonton | 182.50 | CAD/term | 4 | 2026-09/2026-12 | 2026-09-01 | UAlberta Registrar — Non-Instructional Fees 2026-2027 |
| winnipeg | 238.70 | CAD/term | 4 | 2026-09/2026-12 | 2026-09-01 | UManitoba Registrar — Undergraduate tuition and fees |
| quebec | 159.76 | CAD/term | 4 | 2026-09/2026-12 | 2026-08-31 | Université Laval — LPU |
| hamilton | 252.05 | CAD/year | — | 2026-09/2027-08 | 2026-08-22 | McMaster Students Union — HSR Bus Pass |
| waterloo | 137.70 | CAD/term | 4 | 2026-09/2026-12 | 2026-09-01 | UWaterloo Finance — Undergraduate Incidental Fees Fall 2026 |
| london | 323.55 | CAD/year | — | 2026-09/2027-08 | 2026-09-01 | Western Registrar — 2026-27 Ancillary Fees Schedule (PDF) |
| halifax | 177.93 | CAD/term | 8 | 2026-09/2027-04 | 2026-09-01 | Dalhousie — UPass transit pass |
| victoria | 81.00 | CAD/term | 4 | 2026-09/2026-12 | 2026-09-01 | UVSS — U-Pass |
| saskatoon | 100.94 | CAD/term | 4 | 2026-09/2026-12 | 2026-09-01 | USask — Undergraduate tuition and fees 2026-2027 |
| kingston | 180.00 | CAD/year | — | 2026-09/2027-08 | 2026-09-01 | AMS (Queen's) — Bus-it Program |

### How verified
- Each price was fetched from the source URL listed in the row on 2026-12-21 (the `source_locator` gives the table and row). UWO PDF URL checked HTTP 200.
- `npm test`: 223 passed | 16 skipped (coverage tests still skipped until T05); all provenance checks pass.

### Missing / judgement calls for the owner
- None missing. All 15 cities have a row.
- **Halifax:** Dal's dedicated UPass page states `Fall/Winter 2026/27: $177.93` (used); Dal's general fees page shows `$177.90` for the fall term and a 2026-27 budget report shows `$177.90`. Recorded as an 8-month Fall/Winter pass (`CAD/term`, `term_months=8`, Sept 1–Apr 30); Winter-only and Summer are `$88.96` each. The $0.03 discrepancy between Dal pages is noted in `notes`.
- **Calgary:** UCalgary assesses a different price each term: Fall 2026 `$175.00` (used, currently in effect), Winter 2027 `$180.25` (noted in `notes` and `source_locator`). One row per city per the task, so the spring/summer rate is not recorded.
- **Hamilton (McMaster):** MSU FAQ and Bylaw 8 Appendix A both state `$252.05` for 2026/2027 (used); a 2026 referendum set the 3-year maximum at `$260.90`, which is a ceiling, not the billed fee. Pass is a 12-month pass (Aug 22, 2026 – Aug 21, 2027) → `CAD/year`.
- **Montreal (McGill):** McGill has no U-Pass; full-time students buy the STM student reduced fare individually (`$66/month`, Zone A, photo OPUS $15). STM fare schedule effective 2026-07-01; `period` is the month observed (`2026-09`).
- **Quebec City (Laval):** LPU is charged as a mandatory institutional fee per session (`$159.76`), Fall session valid Aug 31 – Dec 31; not valid in summer. French page used; `source_locator` quotes it.
- **Toronto (U of T):** No U-Pass; TTC Post-Secondary Monthly Pass `$128.15/month` requires the TTC Post-Secondary Photo ID Card (`$5.25`). The TTC page does not state a fare effective date, so `effective_date` is the start of the 2026–27 fall term (`2026-09-01`).
- **Waterloo:** GRT U-Pass `$137.70/term` confirmed on both UWaterloo Fall 2026 incidental fees page and WUSA (Fall and Winter 2027); GRT's base U-Pass price is `$131.14` with WUSA adding admin/reserve on top, so the `$137.70` line on the university page is the published student charge.
- **Edmonton:** UAlberta charges `$182.50/term` (used); the City of Edmonton's table rounds the 2026/27 rate to `$182`.
- **Victoria:** UVSS and UVic pages both state `$81` per term (4 months); a search snippet from `suo.ca` mentioning `$71` was not from UVic's student society and was ignored.
