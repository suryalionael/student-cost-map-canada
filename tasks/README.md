# Task queue

Builder (OpenCode): do **one task at a time, in order**, on its own branch. Read SPEC.md + the task file.
Dependencies are in each file. Fill the `## Builder report` and stop.

| # | Task | Who | Depends on | Est. |
|---|---|---|---|---|
| T01 | [Astro scaffold + Vercel-ready build](T01-scaffold.md) | OpenCode | — | 1.5 h |
| T02 | [Minimum wages + work cap figures](T02-wages-workcap.md) | OpenCode, owner verifies | — | 1.5 h |
| T03 | [CMHC rents for 15 cities](T03-cmhc-rents.md) | OpenCode, owner verifies | — | 2.5 h |
| T04 | [Student transit passes](T04-transit.md) | OpenCode, owner verifies | — | 2 h |
| T05 | [Calculation library](T05-calc-lib.md) | OpenCode | — | 2 h |
| T06 | [Calculator page](T06-calculator-page.md) | OpenCode | T01, T05 | 2.5 h |
| T07 | [Compare page: ranking + map](T07-compare-page.md) | OpenCode | T06 | 2.5 h |
| T08 | [Methodology page](T08-methodology-page.md) | OpenCode | T01 | 1 h |
| T09 | [Deploy to Vercel](T09-deploy.md) | owner (+OpenCode) | T06–T08 | 0.5 h |
| T10 | [Azure source watcher (phase 2)](T10-azure-watcher.md) | OpenCode, owner deploys | T02–T04 | 3 h |
| T11 | [Watcher and site fixes](T11-watcher-and-site-fixes.md) | Claude, at the owner's request | T09, T10 | — |

T02–T05 don't depend on each other: you can run them in parallel OpenCode sessions on separate branches.

## Review loop
After each task: owner tells Claude "review T0N", Claude reads the diff and the task file, then returns merge / fix-first.
