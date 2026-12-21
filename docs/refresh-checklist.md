# Yearly refresh checklist

Run each **January**, after CMHC publishes the Rental Market Survey (usually December).
The provenance test fails once any `retrieved_date` is more than 400 days old, so this can't be skipped silently.

- [ ] Branch `refresh/YYYY`.
- [ ] **CMHC rents.** In the Housing Market Information Portal, open each CMA in `data/cities.csv` and
      copy bachelor, 1-bed and 2-bed average rents. Add **new** rows with the new period. Don't overwrite
      old rows; the app picks the latest period.
- [ ] **Minimum wages.** Check every province in `cities.csv`. Most change on Oct 1, some on April 1. Add any
      announced future rate as its own row with its `effective_date`.
- [ ] **Transit passes.** Check each reference school's U-Pass / student pass page for the coming academic year.
- [ ] **Work cap.** Re-check the IRCC off-campus work page; the rule has changed several times since 2022.
- [ ] Remove rows older than two periods (keep git history as the archive).
- [ ] `npm test` is green, and the coverage test passes.
- [ ] Spot-check five random rows against their `source_url` by hand.
- [ ] Update the "Survey month" line in `docs/methodology.md`.
- [ ] Merge, confirm the Vercel deploy, and check that `/methodology` shows the new dates.
- [ ] Close the source-watcher issues for this cycle (phase 2).
