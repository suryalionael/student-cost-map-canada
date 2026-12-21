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
