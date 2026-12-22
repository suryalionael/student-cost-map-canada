# T11 — Watcher and site fixes

The owner asked Claude to do this one directly, so it departs from the usual builder/architect split.

## Data check, 2026-12-22
All 68 figures were compared with their source pages and match. 66 were read by script or from the
CMHC tables; the UAlberta fees page (U-Pass $182.50) and the IRCC work page (24 hours) were opened in a
browser. Added UCalgary's Winter 2027 U-Pass, $180.25 from 2027-01-01.

## Watcher
- Hashes visible text instead of raw HTML.
- Saves its records after reporting, so a rejected GitHub call no longer loses a change.
- Comments on the open issue instead of replacing its text, which dropped earlier findings.
- Notices a change made while a page was failing.
- Says which figures' values left a changed page.
- Lists sites that block it for a check by hand every 90 days.
- Warns when the GitHub token has under 30 days left.
- Stored records use a new partition key, so the first run after deployment is a silent baseline.

## Site (Lighthouse accessibility: 100 on all three pages)
- City links on the compare page keep your inputs. Before, they opened the calculator with the defaults.
- The address bar holds the scenario, so a result can be shared or bookmarked.
- The calculator recomputes on load, so a rate that starts between builds is used.
- The menu marks the current page on every page.
- Added a 404 page, favicon, `robots.txt`, canonical and Open Graph tags, and security headers.
