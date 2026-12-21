# T08 — Methodology page (`/methodology`)

## Goal
Render `docs/methodology.md`, then a generated table of every row in `figures.csv`
(metric, place, value + unit, source link, retrieved, effective, estimate badge, notes).

## Must
- Grouped by metric; place shows city name or province code.
- A "Last data refresh" line = max `retrieved_date`.
- Link to the refresh checklist on GitHub (placeholder URL constant until the repo is public).

## Acceptance
build + tests green; every figure row appears exactly once.

## Questions for architect

## Builder report
