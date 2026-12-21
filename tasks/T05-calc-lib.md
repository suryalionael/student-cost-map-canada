# T05 — Calculation library (pure functions)

## Goal
`src/lib/calc.ts` implementing SPEC §3.1 and §4.3, fully unit-tested with **synthetic** fixtures (not real data).

## API (implement exactly)
```ts
import type { City, Figure, Metric } from "./schema";
export type StudentType = "international" | "domestic";
export type TermType = "in_session" | "scheduled_break" | "coop";
export type Housing = "bachelor" | "one_bedroom" | "share_of_two_bedroom";
export interface Scenario { cityId: string; studentType: StudentType; termType: TermType;
  hoursPerWeek: number; housing: Housing; otherMonthly: number }
export interface Warning { kind: "work_cap" | "estimate"; message: string; figureId?: string }
export interface Result { incomeMonthly: number; rentMonthly: number; transitMonthly: number;
  otherMonthly: number; costsMonthly: number; gapMonthly: number; breakEvenHours: number;
  usedFigureIds: string[]; warnings: Warning[] }
export type Outcome = { ok: true; result: Result } | { ok: false; missing: Metric[] };
export function compute(s: Scenario, figures: Figure[], cities: City[], asOf: Date): Outcome;
export function pickFigure(figures: Figure[], metric: Metric, scope: string, asOf: Date): Figure | undefined;
export function loadValidated(): { cities: City[]; figures: Figure[] }; // parses CSVs via schema, throws on invalid
```
`pickFigure`: latest `effective_date` ≤ `asOf`; tie → latest `retrieved_date`.
`breakEvenHours` rounded to 1 decimal; money not rounded.

## Required test cases (`tests/calc.test.ts`, synthetic figures)
1. wage 20, 20 h, bachelor 1500, transit 120 CAD/month, other 0 → income 1733.33…, costs 1620, gap ≈ 113.33, breakEven 18.7.
2. share_of_two_bedroom with 2BR 2400 → rent 1200 and an `estimate` warning.
3. transit 400 CAD/term, term_months 4 → 100/month. 1200 CAD/year → 100/month.
4. cap 24: international + in_session + 25 h → `work_cap` warning; coop → none; domestic → none; 24 h → none.
5. two ON wage rows effective 2025-10-01 (17.60) and 2026-10-01 (18.00); asOf 2026-06-01 → 17.60.
6. city with no transit row → `{ ok: false, missing: ["transit_student_pass"] }`.
7. usedFigureIds lists every row the result depends on.
Also un-skip `tests/coverage.test.ts` **only if** T02–T04 are merged; otherwise leave it and say so.

## Acceptance
`npm test` + `npm run typecheck` green. No UI code.

## Questions for architect

## Builder report

### What changed
- Added `src/lib/calc.ts` implementing the exact API: `compute`, `pickFigure`, `loadValidated`, plus the `StudentType`, `TermType`, `Housing`, `Scenario`, `Warning`, `Result`, `Outcome` types imported from `./schema`.
- Added `tests/calc.test.ts` with synthetic fixtures (built via `FigureSchema.parse`, no real data rows used): tests 1–7 from the task plus a retrieved-date tie-break for `pickFigure` and a `loadValidated()` smoke test.
- Un-skipped `tests/coverage.test.ts` (`describe.skip` → `describe`) because T02–T04 are merged and every city now has every metric it needs.
- No UI code; no dependency added.

### Implementation notes
- `pickFigure`: filters metric + scope, ignores `effective_date > asOf` (compared as UTC calendar date `YYYY-MM-DD`), picks latest `effective_date`, tie-break latest `retrieved_date`.
- `compute`: requires `min_wage_hourly` (city province), the housing rent metric (city), and `transit_student_pass` (city). It requires `work_cap_hours_week` (CA) only when the warning can apply (`international` + `in_session`), so a domestic or co-op scenario never fails on a missing cap. Missing metrics are returned in the order wage → rent → transit → work cap.
- Income = `wage × hoursPerWeek × WEEKS_PER_MONTH` (`WEEKS_PER_MONTH` imported from `schema.ts`, no literal). Housing hours are not capped in the math; the cap is shown as the `work_cap` warning.
- `share_of_two_bedroom` = 2BR ÷ 2 with an `estimate` warning pointing at the 2BR `figureId`; `usedFigureIds` includes the 2BR row.
- Transit conversion: `CAD/month` as is, `CAD/term` ÷ `term_months` (throws if `term_months` is null), `CAD/year` ÷ 12.
- `breakEvenHours` rounded to 1 decimal (`Math.round(x * 10) / 10`); money values are not rounded.
- `usedFigureIds` = wage, rent, transit rows, plus the cap row only when it was actually consulted (international + in_session); warning messages include the figure URL/date or `figureId`.
- `loadValidated()` parses both CSVs through `CitySchema` / `FigureSchema` and throws on invalid rows; unknown `cityId` throws in `compute` (not covered by the `Outcome` type).

### How verified
- `npm test`: 249 passed, 0 skipped (3 files), including un-skipped data coverage for all 15 cities.
- `npm run typecheck`: 0 errors (one pre-existing Zod deprecation hint in architect-owned `src/lib/schema.ts:60`, untouched).

### Notes for owner / architect
- `tests/calc.test.ts` uses `asOf = 2026-12-21` and a synthetic cap row effective `2026-12-14` to mirror the real data's dates.
- `loadValidated()` is not yet called by any page; T06 will be the first caller.
