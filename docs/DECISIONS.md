# Decision log

Newest first. Format: date — decision — why — revisit if.

- **2026-12-22 — Script and styles are inlined in each page.** *Why:* Vercel lets browsers keep build files for a
  year, including a 404 returned while a deploy is switching over, which broke the calculator in a browser
  that hit it. Moving them out of `/_astro` did not change the header. *Revisit if:* the script grows a lot.
- **2026-12-22 — One page for the calculator, map and city table; `/compare` redirects to it.** *Why:* the
  two pages asked the same questions, and the map is more useful beside the inputs that change it.
  *Revisit if:* the page needs much more than this.
- **2026-12-22 — Illustrated SVG map instead of Leaflet.** *Why:* 15 fixed cities don't need zooming or street
  tiles, and it removes a dependency and the calls to a tile server. *Revisit if:* cities are added
  faster than landmarks can be drawn.
- **2026-12-22 — Light theme only.** *Why:* the map and landmarks are drawn for white paper. *Revisit if:* readers ask.
- **2026-12-22 — The watcher hashes visible text, not raw HTML.** *Why:* fetching every source twice within
  minutes, 7 readable pages had different HTML and none had different text, so raw hashes would have
  raised false alarms every week. *Revisit if:* a source renders its figures with JavaScript.
- **2026-12-22 — Sites that block bots are checked by hand every 90 days.** *Why:* a weekly 403 says nothing
  about the figure, and we don't disguise the watcher to get around a block. *Revisit if:* the list
  grows past a few sites.
- **2026-12-21 — Vercel for the site, Azure for the data-ops side.** Static Astro site on Vercel Hobby
  (free, Git-connected previews). Azure hosts the phase-2 source watcher (Functions + Table Storage).
  *Why:* the site needs no server; Azure is used where it adds something, watching sources, and the
  owner wants Azure practice. *Revisit if:* Vercel Hobby terms block the use, in which case
  Azure Static Web Apps (Free) is the drop-in alternative.
- **2026-12-21 — CSV, not a database.** Two CSV files in git are the dataset. *Why:* ~100 rows,
  diffs are reviewable, figures are verified by hand. *Revisit if:* > 1,000 rows or multiple years shown.
- **2026-12-21 — Derived values are computed, never stored.** e.g. share-of-2BR rent. *Why:* a stored
  row needs a source URL; a derived value has none, so storing it would fake provenance.
- **2026-12-21 — Gross income only in v1.** *Why:* net pay needs CPP/EI/tax logic per province, too
  much for the 18 h budget and easy to get wrong. Shown clearly as gross.
- **2026-12-21 — Claude = architect/reviewer, OpenCode = builder.** Roles in AGENTS.md. *Why:* owner is
  practising a two-agent workflow and wants to use Claude for decisions and review only.
- **2026-12-21 — City set = 15 cities, see data/cities.csv.** Covers the 7 provinces with major student
  populations. No NL/NB/PE city in v1. *Revisit if:* adding cities in v2.
