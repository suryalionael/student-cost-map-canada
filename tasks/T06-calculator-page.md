# T06 — Calculator page (`/`)

## Goal
SPEC §3.1 UI, using `compute()` from T05. Data loaded at build time and serialized into the page;
recomputation happens client-side on input change (a small island or plain `<script>`, no framework needed).

## Must
- Labelled inputs per SPEC table; hours default switches to 37.5 when term = coop (unless user edited it).
- Result: big gap sentence ("You'd be $412 short each month"), breakdown table, break-even hours.
- Each number has a footnote link → source list under the result (source name, link, retrieved, effective).
- Warnings inline with `role="status"`. "Gross, before tax, CPP and EI" next to income.
- Missing data → "We don't have {metric} for {city} yet" instead of a result.
- Works without JS: shows the default scenario rendered at build time.

## Acceptance
build + tests green; keyboard-only usable; Lighthouse a11y ≥ 95 (report the score).

## Questions for architect

## Builder report
