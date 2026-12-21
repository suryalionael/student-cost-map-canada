# AGENTS.md — rules for every coding agent in this repo

This file is read by OpenCode (builder) and Claude Code (architect, via `CLAUDE.md`).
`SPEC.md` is the source of truth for *what* to build. This file is *how* to work.

## Roles

| Role | Who | Does | Does not |
|---|---|---|---|
| Architect | Claude Code | Writes `SPEC.md`, `docs/DECISIONS.md`, task files in `tasks/`, reviews diffs | Write feature code |
| Builder | OpenCode | Implements one task file at a time, keeps tests green | Change `SPEC.md`, the schema, or a task's acceptance criteria |
| Owner | The human | Picks the next task, verifies every data figure, merges | — |

If the spec is wrong or unclear, the builder **stops and writes the question** at the bottom of the
task file under `## Questions for architect`. It does not guess and does not edit the spec.

## Workflow (one task = one branch)

1. Read `SPEC.md`, then the task file `tasks/TNN-*.md`. Nothing else is in scope.
2. Branch: `git switch -c task/TNN-short-name`.
3. Implement. Run `npm test` (and `npm run build` once the site exists) until green.
4. Commit with message `TNN: <summary>`. No AI attribution trailers.
5. Fill in `## Builder report` at the bottom of the task file: what changed, how you verified it,
   anything you skipped. Then stop. The owner asks the architect to review the diff.

## Hard rules

### Data provenance (the point of this project)
- **Never type a number from memory.** Every value in `data/figures.csv` must be copied from the
  page at its `source_url`, on the `retrieved_date` you write.
- `source_locator` must let a human find the number in under a minute
  (e.g. `Table 1.1.2 'Private Apartment Average Rents', row Toronto CMA, col Bachelor, Oct-2025`).
- If a page can't be fetched or the number isn't on it, **leave the row out** and list it under
  `## Builder report → Missing`. A missing figure is fine. An invented one fails the project.
- Values the app *computes* (e.g. share-of-2BR rent) are never stored in `figures.csv`.
  They live in code and are labelled as estimates in the UI.
- `npm test` runs `tests/provenance.test.ts`. Never weaken, skip or delete those checks.

### Code
- TypeScript, strict mode. No `any` without a comment saying why.
- Pure calculation logic lives in `src/lib/` and is unit-tested. UI never does arithmetic itself.
- No runtime network calls from the site: data is bundled at build time. No trackers, no cookies.
- No new dependency without a one-line reason in the builder report.
- Accessibility: every chart/map has a text/table equivalent; inputs have labels.

### Money and units
- All money in CAD, stored as numbers (not strings), rounded only at display time.
- Monthly conversion of hours: `hours_per_week × 52 / 12`. Use the constant `WEEKS_PER_MONTH`
  from `src/lib/`, never a literal.
- Income is **gross** (before CPP/EI/tax). The UI must say so next to every income figure.

## Commands

```bash
npm install
npm test            # vitest: provenance + unit tests
npm run test:watch
npm run build       # after T01
```

## Layout

```
SPEC.md              product + data + architecture spec (architect owns)
docs/DECISIONS.md    decision log (architect owns)
docs/                methodology, refresh checklist, azure plan
tasks/               task queue, one file per task (builder reads, fills report)
data/cities.csv      the 15 cities
data/figures.csv     every sourced number
src/lib/             schema, data loading, calculations
tests/               vitest
```
