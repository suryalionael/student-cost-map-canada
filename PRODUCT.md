# Product

<!-- impeccable:product-schema 1 -->
<!-- Written from SPEC.md, docs/methodology.md and the shipped site. Not a new interview. -->

## Platform

web

## Users
- Primary: international students choosing between offers, limited by the off-campus work cap during term.
- Secondary: domestic students picking a co-op placement city.

## Product Purpose
Answers one question: if I work N hours a week at minimum wage, how far short of rent and transit am I each
month, here versus there? It covers 15 Canadian student cities.

## Positioning
It turns weekly work hours into rent and transit covered, city by city, and every number carries its source,
effective date and retrieval date.

## Operating Context
Used while weighing school offers or co-op cities, on a phone or a laptop, often with several cities in mind.

## Capabilities and Constraints
- Calculator: city, student type, term type, hours, housing, other costs. Gives income, costs, gap, break-even hours.
- Compare: the same inputs for all 15 cities, sortable, with a map and an equivalent table.
- Methodology: formulas, limits and every sourced figure.
- Static site. No trackers, cookies or runtime data calls. Income is gross and must be labelled so.
- Half of a two-bedroom rent is an estimate and must be labelled so.
- Money is in CAD. CMHC averages are a floor for new leases.

## Evidence on Hand
`data/figures.csv` and `data/cities.csv`. There are no testimonials, user counts or endorsements; never invent any.

## Product Principles
1. The answer comes first; the working and the sources are one step away.
2. A missing figure is stated, never guessed.
3. Estimates are always labelled.
4. A comparison between cities uses the same inputs for each.

## Accessibility & Inclusion
Lighthouse accessibility of at least 95. Every chart or map has a text or table equivalent. Many readers use
English as an additional language, so copy stays plain.
